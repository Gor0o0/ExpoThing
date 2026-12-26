'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {once}=require('node:events'),WS=require('ws');
const {startHost}=require('../scripts/coop/host.cjs'),{desktopSave,desktopStorage,listCoopSaves}=require('../scripts/coop/save.cjs');
const {COOP_PROTOCOL,TRAINING_FOE}=require('../src/game/coopRoom.ts');
const delay=ms=>new Promise(r=>setTimeout(r,ms));
async function main(){
 const native=!!process.env.NATIVE_CP,dir=fs.mkdtempSync(path.join(os.tmpdir(),'coop-map-dismiss-')),clients=[];let h;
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
   dismiss:(offer,extra={})=>c.send({type:'dismissMapInvite',seq:++c.actions,offer,...extra}),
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
  assert(a.state().mapInviteDismiss);assert.equal(a.state().mapOffers,undefined);let i=b.messages.length;a.invite('training');b.invite('wind-1');
  const first=await state(b,m=>m.mapOffers?.every(Boolean),i),aOffer=first.mapOffers[0].serial,bOffer=first.mapOffers[1].serial;
  await err(b,'invalid map invite intent',()=>b.dismiss(aOffer,{actor:0,x:100}));
  await err(b,'map invite unavailable',()=>b.dismiss(aOffer+100));
  i=a.messages.length;b.dismiss(aOffer);const declined=await state(a,m=>m.mapOffers?.[0]===null&&m.mapOffers?.[1]?.serial===bOffer,i);
  assert.deepEqual(declined.pings.map(p=>p.actor),[1]);assert.deepEqual((await b.wait(m=>m.type==='state'&&m.revision===declined.revision)).mapOffers,declined.mapOffers);
  i=b.messages.length;b.dismiss(bOffer);const cleared=await state(b,m=>!m.mapOffers&&m.pings.length===0,i);
  assert((await a.wait(m=>m.type==='state'&&m.revision===cleared.revision)).pings.length===0);
  await err(b,'rendezvous unavailable',()=>b.accept(aOffer));await delay(1050);
  i=b.messages.length;a.invite('rest-0');const replacement=await state(b,m=>m.mapOffers?.[0]?.marker==='rest-0',i);
  assert(replacement.mapOffers[0].serial>aOffer);await err(b,'map invite unavailable',()=>b.dismiss(aOffer));assert.equal(b.state().mapOffers[0].serial,replacement.mapOffers[0].serial);
  i=b.messages.length;a.dismiss(replacement.mapOffers[0].serial);await state(b,m=>!m.mapOffers&&m.pings.length===0,i);
  await delay(1050);a.move({...TRAINING_FOE,x:-1.7,y:3.708,z:20});await delay(140);i=b.messages.length;a.ping();await state(b,m=>m.pings.length===1&&!m.mapOffers,i);
  await err(b,'map invite unavailable',()=>b.dismiss(replacement.mapOffers[0].serial));assert.equal(b.state().pings.length,1);
  assert.equal(cleared.players[0].x,-1.7);assert.equal(cleared.players[1].x,1.7);assert(cleared.players.every(p=>p.hp===5));
  assert.deepEqual(info(),unchanged);assert.deepEqual(bytes(),before);
  await close();const url2=await host();a=client(url2);b=client(url2);await a.join();await b.join();const restored=await state(a,m=>m.players.length===2);assert.equal(restored.mapOffers,undefined);assert.deepEqual(restored.pings,[]);assert.deepEqual(info(),unchanged);assert.deepEqual(bytes(),before);
  console.log('PASS '+(native?'packaged native AAR':'desktop')+' two-client decline and withdraw exact invitations, crossed offers independent, stale and ordinary ping safe, exact matching snapshots, no teleport or V1 writes');
 }finally{if(h)await close();fs.rmSync(dir,{recursive:true,force:true});}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
