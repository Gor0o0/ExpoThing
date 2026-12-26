'use strict';
const assert=require('node:assert/strict');
const {once}=require('node:events');
const WS=require('ws');
const {startHost}=require('../scripts/coop/host.cjs');
const delay=ms=>new Promise(r=>setTimeout(r,ms));
async function main(){
 const native=!!process.env.NATIVE_CP,h=native?await require('../evidence/native-transport.cjs').nativeHost({code:'724851'}):startHost({port:0,code:'724851'});
 if(!native)await once(h.server,'listening');
 const url='ws://127.0.0.1:'+h.server.address().port,clients=[];
 function connect(token){
  const ws=new WS(url),messages=[];clients.push(ws);ws.on('message',raw=>messages.push(JSON.parse(raw.toString())));ws.on('error',()=>{});
  const c={ws,messages,seq:0,actionSeq:0,pos:null,timer:null,
   wait:async (pred,after=0)=>{for(let i=0;i<1000;i++){const m=messages.slice(after).find(pred);if(m)return m;await delay(10);}throw Error('timeout '+JSON.stringify(messages.slice(Math.max(after,messages.length-6))));},
   send:m=>{if(ws.readyState===WS.OPEN)ws.send(JSON.stringify(m));},
   publish:()=>{if(c.pos)c.send({type:'pose',seq:++c.seq,...c.pos,face:Math.PI,pace:0,menu:false,blocked:false});},
   move:(x,y,z)=>{c.pos={x,y,z};c.publish();},
   cast:(extra={})=>c.send({type:'cast',seq:++c.actionSeq,target:0,...c.pos,...extra}),
   join:async()=>{if(ws.readyState!==WS.OPEN)await once(ws,'open');c.send({type:'join',version:12,code:'724851',...(token?{token}:{})});const w=await c.wait(m=>m.type==='welcome');c.id=w.id;c.token=w.token;return w;},
   start:()=>{c.timer=setInterval(c.publish,100);ws.once('close',()=>clearInterval(c.timer));},
   latest:()=>messages.filter(m=>m.type==='state').at(-1)
  };return c;
 }
 async function startCast(c,other){
  const after=c.messages.length;c.cast();
  const started=await c.wait(m=>m.type==='castStarted'&&m.actor===c.id,after);
  assert.deepEqual(started,await other.wait(m=>m.type==='castStarted'&&m.serial===started.serial));
  return started;
 }
 async function resolve(c,other,serial,outcome,hp,damage){
  const event=await c.wait(m=>m.type==='castResolved'&&m.serial===serial);
  assert.deepEqual(event,await other.wait(m=>m.type==='castResolved'&&m.serial===serial));
  assert.equal(event.outcome,outcome);assert.equal(event.enemyHp,hp);assert.equal(event.damage,damage);return event;
 }
 async function err(c,reason,send){const after=c.messages.length;send();await c.wait(m=>m.type==='error'&&m.reason===reason,after);}
 async function ready(c){const after=c.messages.length;await c.wait(m=>m.type==='state'&&m.players.some(p=>p.id===c.id&&p.abilityCooldown===0&&!p.casting),after);}
 try{
  const a=connect(),b=connect();await a.join();const bw=await b.join();
  a.move(0,3.55,26.5);b.move(0,3.55,26.5);a.start();b.start();await delay(150);
  await err(a,'ability out of range',()=>a.cast()); // 9.5m > Seal range
  await err(b,'invalid attack',()=>b.cast({hero:0}));
  await err(b,'invalid attack',()=>b.cast({kind:'seal'}));
  await err(b,'invalid attack',()=>b.cast({damage:999}));
  await err(b,'invalid attack',()=>b.cast({center:{x:0,y:3.9,z:17}}));
  await err(b,'invalid origin',()=>b.cast({x:4}));
  // Mid-cast disconnection cancels once, retains cooldown/token state, no damage.
  const interrupted=await startCast(b,a);assert.equal(interrupted.kind,'ray');assert.equal(interrupted.windupMs,480);
  await err(b,'ability casting',()=>b.cast());
  await err(b,'ability casting',()=>b.send({type:'attack',seq:++b.actionSeq,target:0,...b.pos}));
  b.ws.close();
  const cancelled=await a.wait(m=>m.type==='castResolved'&&m.serial===interrupted.serial);
  assert.equal(cancelled.outcome,'cancelled');assert.equal(cancelled.enemyHp,6);assert.equal(cancelled.damage,0);
  const resumed=connect(bw.token);await resumed.join();resumed.move(0,3.55,26.5);resumed.start();await delay(100);
  await err(resumed,'ability cooling down',()=>resumed.cast());
  await ready(resumed);
  // Same 9.5m range now valid for Yuki, resolution is delayed and host-owned.
  const r=await startCast(resumed,a);assert.equal(r.hero,1);assert.equal(r.kind,'ray');
  const pending=await a.wait(m=>m.type==='state'&&m.casts.some(c=>c.serial===r.serial));assert.equal(pending.enemy.hp,6);
  await resolve(resumed,a,r.serial,'hit',4,2);
  // Lissa Seal commits a fixed placement while the real host enemy chases.
  a.move(0,3.55,20);await delay(120);
  const seal=await startCast(a,resumed);assert.equal(seal.kind,'seal');assert.equal(seal.windupMs,660);
  const moved=await a.wait(m=>m.type==='state'&&m.casts.some(c=>c.serial===seal.serial)&&Math.hypot(m.enemy.x-seal.center.x,m.enemy.z-seal.center.z)>.02);
  assert.deepEqual(moved.casts.find(c=>c.serial===seal.serial).center,seal.center);
  await err(a,'in combat',()=>a.send({type:'pose',seq:++a.seq,...a.pos,face:0,pace:0,menu:true,blocked:false}));
  await resolve(a,resumed,seal.serial,'hit',2,2);
  a.move(0,3.55,26.5);
  await ready(a);await ready(resumed);
  // Both abilities wind up at once; shorter disk follows a moving enemy,
  // resolves lethal first, and cancels pending Seal exactly once.
  a.move(0,3.55,20);await delay(130);
  const lastSeal=await startCast(a,resumed),lastRay=await startCast(resumed,a);
  const track=await a.wait(m=>m.type==='state'&&m.casts.some(c=>c.serial===lastRay.serial&&Math.hypot(c.center.x-lastRay.center.x,c.center.z-lastRay.center.z)>.02));
  assert.deepEqual(track.casts.find(c=>c.serial===lastRay.serial).center,{x:track.enemy.x,y:track.enemy.y,z:track.enemy.z});
  await resolve(resumed,a,lastRay.serial,'hit',0,2);
  await resolve(a,resumed,lastSeal.serial,'cancelled',0,0);
  await a.wait(m=>m.type==='state'&&m.enemy.hp===0&&m.casts.length===0);
  assert.equal(a.messages.filter(m=>m.type==='castResolved'&&m.serial===lastRay.serial).length,1);
  assert.equal(a.messages.filter(m=>m.type==='castResolved'&&m.serial===lastSeal.serial).length,1);
  await err(resumed,'enemy defeated',()=>resumed.cast());
  console.log('PASS '+(native?'native packaged':'desktop')+' active two-hero abilities: host-owned identity/range/damage/cooldown; cancel on disconnect and retain cooldown; fixed Seal vs tracking disk; telegraph pending without damage; simultaneous lethal/cancel exactly once');
 }finally{for(const ws of clients)ws.terminate();await h.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
