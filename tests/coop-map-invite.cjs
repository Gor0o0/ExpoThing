'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {once}=require('node:events'),WS=require('ws');
const {startHost}=require('../scripts/coop/host.cjs'),{desktopSave,desktopStorage,listCoopSaves}=require('../scripts/coop/save.cjs');
const {COOP_PROTOCOL,roomMapInvitePoint,TRAINING_FOE}=require('../src/game/coopRoom.ts');
const delay=ms=>new Promise(r=>setTimeout(r,ms));
async function main(){
 const native=!!process.env.NATIVE_CP,dir=fs.mkdtempSync(path.join(os.tmpdir(),'coop-map-invite-')),clients=[];let h;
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
   invite:(marker,extra={})=>c.send({type:'pingMarker',seq:++c.actions,marker,...extra}),
   state:()=>messages.filter(m=>m.type==='state').at(-1)
  };return c;
 }
 async function close(){for(const ws of clients.splice(0))ws.terminate();await h.close();h=null;}
 const err=async(c,reason,send)=>{const after=c.messages.length;send();await c.wait(m=>m.type==='error'&&m.reason===reason,after);};
 const state=(c,pred,after=0)=>c.wait(m=>m.type==='state'&&pred(m),after);
 try{
  const save=desktopSave({dir,slot:2,mode:'create'});assert(save.persist({foeHp:0,relayCompleted:false}));save.close();const unchanged=info();
  const bytes=()=>Object.fromEntries(fs.readdirSync(dir).filter(n=>n.endsWith('.json')).map(n=>[n,fs.readFileSync(path.join(dir,n),'utf8')]));
  const before=bytes();const url=await host();let a=client(url),b=client(url);await a.join();await b.join();
  a.move(TRAINING_FOE);b.move({...TRAINING_FOE,x:1});a.start();b.start();await delay(160);
  assert.equal(a.state().mapInvites,true);assert.equal(a.state().lookout,undefined);
  await err(a,'map invite unavailable',()=>a.invite('rotor-1')); // must be in safe menu
  a.move(TRAINING_FOE,{menu:true});await delay(140);
  await err(a,'invalid map invite intent',()=>a.invite('rotor-1',{x:80,actor:1}));
  for(const marker of ['__proto__','survey-0','east-lookout','east-south','rotor-2'])await err(a,'map invite unavailable',()=>a.invite(marker));
  assert.deepEqual(a.state().pings,[]);let i=b.messages.length;a.invite('rotor-1');
  const first=await state(b,m=>m.pings.length===1,i),p=roomMapInvitePoint('rotor-1',false,0,false);
  assert.deepEqual({...first.pings[0],remainingMs:20000},{actor:0,...p,remainingMs:20000});// The real host timestamps creation and broadcast separately. Exact 20s is covered by the fake-clock tests.
  assert(first.pings[0].remainingMs>=19950&&first.pings[0].remainingMs<=20000);
  assert.deepEqual((await a.wait(m=>m.type==='state'&&m.revision===first.revision)).pings,first.pings);
  assert.equal(first.players.find(p=>p.id===0).x,TRAINING_FOE.x); // no teleport
  await err(a,'ping cooling down',()=>a.invite('wind-1'));
  b.move({...TRAINING_FOE,x:1},{menu:true});await delay(140);i=a.messages.length;b.invite('rest-0');
  const both=await state(a,m=>m.pings.length===2,i);assert.equal(both.pings[0].x,p.x);assert.deepEqual({...both.pings[1],remainingMs:20000},{actor:1,...roomMapInvitePoint('rest-0',false,0,false),remainingMs:20000});
  a.move(TRAINING_FOE,{menu:false});await delay(140);i=b.messages.length;a.ping();await state(b,m=>m.pings.length===1&&m.pings[0].actor===1,i);
  await delay(1050);a.move(TRAINING_FOE,{menu:true});await delay(140);a.invite('wind-1');await state(b,m=>m.pings.length===2&&m.pings[0].x===1.7);
  const oldToken=a.token;i=b.messages.length;a.ws.close();await state(b,m=>m.pings.length===0&&m.players.some(p=>p.id===0&&!p.connected),i);
  await err(b,'map invite unavailable',()=>b.invite('rest-1'));
  a=client(url,oldToken);await a.join();a.move(TRAINING_FOE);a.start();await delay(160);assert.equal(a.state().pings.length,0);
  assert.deepEqual(info(),unchanged);assert.deepEqual(bytes(),before);
  await close();const url2=await host();a=client(url2);b=client(url2);await a.join();await b.join();
  const restored=await state(a,m=>m.players.length===2);assert.equal(restored.pings.length,0);assert.equal(restored.survey.stage,0);assert.deepEqual(info(),unchanged);assert.deepEqual(bytes(),before);
  console.log('PASS '+(native?'packaged native AAR':'desktop')+' two-client canonical map invitations, invalid/locked/forged denied, safe menu required, shared cooldown, independent ordinary clear, no teleport, disconnect/reset and exact V1 save');
 }finally{if(h)await close();fs.rmSync(dir,{recursive:true,force:true});}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
