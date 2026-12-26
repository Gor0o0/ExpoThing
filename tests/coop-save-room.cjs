'use strict';
const assert=require('node:assert/strict'),os=require('node:os'),fs=require('node:fs'),path=require('node:path');
const {once}=require('node:events'),WS=require('ws');
const {startHost}=require('../scripts/coop/host.cjs');
const {desktopSave,desktopStorage,listCoopSaves}=require('../scripts/coop/save.cjs');
const {trainingGround}=require('../src/game/coopRoom.ts');
const delay=ms=>new Promise(r=>setTimeout(r,ms));
async function main(){
 const native=!!process.env.NATIVE_CP,dir=fs.mkdtempSync(path.join(os.tmpdir(),'coop-v14-')),clients=[];let h;
 const storage=desktopStorage(dir);
 const info=()=>listCoopSaves(storage);
 async function host(slot,mode){
  const saveSession=desktopSave({dir,slot,mode});
  h=native?await require('../evidence/native-transport.cjs').nativeHost({code:'724851',trainingAi:false,saveSession}):startHost({port:0,code:'724851',trainingAi:false,saveSession,onSaveError:e=>{throw Error(e);}});
  if(!native)await once(h.server,'listening');
  return 'ws://127.0.0.1:'+h.server.address().port;
 }
 function client(url,token,extra={}){
  const ws=new WS(url),messages=[];clients.push(ws);ws.on('message',raw=>messages.push(JSON.parse(raw.toString())));ws.on('error',()=>{});
  const c={ws,messages,seq:0,actions:0,timer:null,pos:null,
   wait:async (pred,after=0)=>{for(let i=0;i<1200;i++){const m=messages.slice(after).find(pred);if(m)return m;await delay(10);}throw Error('timeout '+JSON.stringify(messages.slice(-3)));},
   send:m=>{if(ws.readyState===WS.OPEN)ws.send(JSON.stringify(m));},
   pose:()=>{if(c.pos)c.send({type:'pose',seq:++c.seq,...c.pos,face:Math.PI,pace:0,menu:false,blocked:false});},
   move:(x,z)=>{c.pos={x,y:trainingGround(x,z),z};c.pose();},
   start:()=>{c.timer=setInterval(c.pose,100);ws.once('close',()=>clearInterval(c.timer));},
   join:async()=>{if(ws.readyState!==WS.OPEN)await once(ws,'open');c.send({type:'join',version:12,code:'724851',...(token?{token}:{}),...extra});},
   welcome:async()=>{const w=await c.wait(m=>m.type==='welcome');c.id=w.id;c.token=w.token;return w;},
   cast:(type='cast')=>c.send({type,seq:++c.actions,target:0,...c.pos}),
   wind:pad=>c.send({type:'wind',seq:++c.actions,pad}),
   state:()=>messages.filter(m=>m.type==='state').at(-1)
  };return c;
 }
 async function pair(url){
  const a=client(url),b=client(url);await a.join();await a.welcome();await b.join();await b.welcome();a.move(-1.7,20);b.move(1.7,20);a.start();b.start();await delay(160);return [a,b];
 }
 async function close(){for(const ws of clients.splice(0))ws.terminate();await h.close();h=null;}
 try{
  let url=await host(1,'create');assert.throws(()=>desktopSave({dir,slot:1,mode:'resume'}),/already/);
  const spoof=client(url,undefined,{saveSlot:2,progress:{foeHp:0,relayCompleted:true}});await spoof.join();await spoof.wait(m=>m.type==='error'&&m.reason==='room code or protocol');
  let [a,b]=await pair(url);assert.equal(a.state().enemy.hp,6);
  b.send({type:'save',slot:2,progress:{foeHp:0,relayCompleted:true}});await b.wait(m=>m.type==='error'&&m.reason==='unknown message');
  assert.equal(info()[1].status,'empty');assert.equal(info()[0].record.revision,0);
  // Guest can make real progress through approved game mechanics, but cannot
  // select storage/forge checkpoint or alter the host's other slots.
  b.cast();const struck=await a.wait(m=>m.type==='castResolved'&&m.actor===1);
  assert.equal(struck.enemyHp,4);await a.wait(m=>m.type==='state'&&m.enemy.hp===4);
  assert.equal(info()[0].record.progress.foeHp,4);const oldToken=b.token;
  await close();
  url=await host(2,'create');[a,b]=await pair(url);assert.equal(b.state().enemy.hp,6);await close();
  url=await host(1,'resume');
  const stale=client(url,oldToken);await stale.join();await stale.wait(m=>m.type==='error'&&m.reason==='expired token');
  [a,b]=await pair(url);assert.equal(a.state().enemy.hp,4);assert.equal(a.state().players[0].hp,5);assert.equal(a.state().players[1].hp,5);
  a.cast();await b.wait(m=>m.type==='state'&&m.enemy.hp===2);
  b.cast();await a.wait(m=>m.type==='state'&&m.enemy.hp===0);
  assert.deepEqual(info()[0].record.progress,{foeHp:0,relayCompleted:false});
  await delay(2400);a.wind(0);await b.wait(m=>m.type==='state'&&m.wind.pads[0]===0);
  b.wind(1);await a.wait(m=>m.type==='state'&&m.wind.openMs>0);
  assert.deepEqual(info()[0].record.progress,{foeHp:0,relayCompleted:true});
  await close();
  url=await host(1,'resume');[a,b]=await pair(url);assert.equal(a.state().enemy.hp,0);
  assert.deepEqual(a.state().wind,{pads:[null,null],openMs:0});
  assert.equal(a.state().players[0].jump,null);assert.equal(a.state().players[0].abilityCooldown,0);
  assert.deepEqual(info()[1].record.progress,{foeHp:6,relayCompleted:false});assert.equal(info()[2].status,'empty');
  // No save-slot ID, revision or dates are transmitted to guest.
  assert(!JSON.stringify(b.messages).includes('updatedAt'));assert(!JSON.stringify(b.messages).includes('saveSlot'));
  console.log('PASS '+(native?'packaged AAR':'desktop')+' independent clients: saved shared damage and completed relay, stop/restart restores only durable room state, other slots distinct, guest direct save/join forgery rejected, guest token not persisted, transient reset');
 }finally{if(h)await close();fs.rmSync(dir,{recursive:true,force:true});}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
