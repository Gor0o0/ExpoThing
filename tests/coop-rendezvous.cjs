'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {once}=require('node:events'),WS=require('ws');
const {startHost}=require('../scripts/coop/host.cjs'),{desktopSave,desktopStorage,listCoopSaves}=require('../scripts/coop/save.cjs');
const {COOP_PROTOCOL,TRAINING_FOE}=require('../src/game/coopRoom.ts');
const delay=ms=>new Promise(r=>setTimeout(r,ms));
async function main(){
 const native=!!process.env.NATIVE_CP,dir=fs.mkdtempSync(path.join(os.tmpdir(),'coop-rendezvous-')),clients=[];let h;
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
   accept:(offer,extra={})=>c.send({type:'acceptInvite',seq:++c.actions,offer,...extra}),
   cancel:(serial)=>c.send({type:'cancelRendezvous',seq:++c.actions,serial}),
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
  a.move({...TRAINING_FOE,z:20,x:-1.7,y:3.708},{menu:true});b.move({...TRAINING_FOE,z:20,x:1.7,y:3.488},{menu:true});a.start();b.start();await delay(160);
  assert.equal(a.state().mapOffers,undefined);let i=b.messages.length;a.invite('training');
  const first=await state(b,m=>m.mapOffers?.[0]?.marker==='training',i),offer=first.mapOffers[0].serial;
  await err(a,'rendezvous unavailable',()=>a.accept(offer));
  await err(b,'invalid rendezvous intent',()=>b.accept(offer,{actor:0,x:100}));
  await err(b,'rendezvous unavailable',()=>b.accept(offer+1));
  i=a.messages.length;b.accept(offer);const accepted=await state(a,m=>!!m.rendezvous,i);
  assert.equal(accepted.rendezvous.actor,0);assert.equal(accepted.rendezvous.marker,'training');assert.equal(accepted.rendezvous.x,0);assert.equal(accepted.rendezvous.z,17);assert.deepEqual(accepted.rendezvous.ready,[false,false]);assert.equal(accepted.pings.length,0);assert.deepEqual(accepted.mapOffers,[null,null]);
  assert.deepEqual((await b.wait(m=>m.type==='state'&&m.revision===accepted.revision)).rendezvous,accepted.rendezvous);
  assert.equal(accepted.players[0].x,-1.7);assert.equal(accepted.players[1].x,1.7);
  await err(a,'rendezvous unavailable',()=>a.cancel(accepted.rendezvous.serial+1));
  i=b.messages.length;a.cancel(accepted.rendezvous.serial);await state(b,m=>!m.rendezvous,i);
  await delay(1050);i=b.messages.length;a.invite('training');const second=await state(b,m=>m.mapOffers?.[0]?.marker==='training',i);assert(second.mapOffers[0].serial>offer);
  await err(b,'rendezvous unavailable',()=>b.accept(offer));i=a.messages.length;b.accept(second.mapOffers[0].serial);const active=await state(a,m=>!!m.rendezvous,i);assert(active.rendezvous.serial>accepted.rendezvous.serial);
  // One owner walks to the target, then leaves; readiness is not sticky.
  a.move(TRAINING_FOE);i=b.messages.length;await state(b,m=>m.rendezvous?.ready[0]===true&&m.rendezvous.ready[1]===false,i);
  a.move({...TRAINING_FOE,x:-2});i=b.messages.length;await state(b,m=>m.rendezvous?.ready[0]===false,i);
  b.move({...TRAINING_FOE,x:.2});i=a.messages.length;await state(a,m=>m.rendezvous?.ready[1]===true&&m.rendezvous.ready[0]===false,i);
  i=b.messages.length;a.move(TRAINING_FOE);
  const completed=await state(b,m=>m.rendezvous?.complete===true,i);assert.deepEqual(completed.rendezvous.ready,[true,true]);assert.deepEqual((await a.wait(m=>m.type==='state'&&m.revision===completed.revision)).rendezvous,completed.rendezvous);assert(completed.players.every(p=>p.hp===5));
  assert.deepEqual(info(),unchanged);assert.deepEqual(bytes(),before);
  const oldToken=a.token;i=b.messages.length;a.ws.close();await state(b,m=>!m.rendezvous&&m.players.some(p=>p.id===0&&!p.connected),i);
  a=client(url,oldToken);await a.join();a.move(TRAINING_FOE);a.start();await delay(160);assert.equal(a.state().rendezvous,undefined);
  await close();const url2=await host();a=client(url2);b=client(url2);await a.join();await b.join();
  const restored=await state(a,m=>m.players.length===2);assert.equal(restored.rendezvous,undefined);assert.equal(restored.survey.stage,0);assert.deepEqual(info(),unchanged);assert.deepEqual(bytes(),before);
  console.log('PASS '+(native?'packaged native AAR':'desktop')+' two-client voluntary rendezvous: correct recipient and current offer required, both canonical matching host state, cancel/reaccept, moving clears, joint arrival, no teleport, disconnect/reset and exact V1 save');
 }finally{if(h)await close();fs.rmSync(dir,{recursive:true,force:true});}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
