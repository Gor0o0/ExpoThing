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
   publish:()=>{if(!c.pos)return;const own=c.latest()?.players.find(p=>p.id===c.id);
    if(own?.motion)c.pos={x:own.x,y:own.y,z:own.z};
    c.send({type:'pose',seq:++c.seq,...c.pos,face:Math.PI,pace:0,menu:false,blocked:false,...(own?.motion?.done?{motionAck:own.motion.serial}:{})});},
   move:(x,y,z)=>{c.pos={x,y,z};c.publish();},
   cast:(extra={})=>c.send({type:'cast',seq:++c.actionSeq,target:0,...c.pos,...extra}),
   field:(extra={})=>c.send({type:'castField',seq:++c.actionSeq,target:0,...c.pos,...extra}),
   alt:(extra={})=>c.send({type:'castAlt',seq:++c.actionSeq,target:0,...c.pos,...extra}),
   join:async()=>{if(ws.readyState!==WS.OPEN)await once(ws,'open');c.send({type:'join',version:12,code:'724851',...(token?{token}:{})});const w=await c.wait(m=>m.type==='welcome');c.id=w.id;c.token=w.token;return w;},
   start:()=>{c.timer=setInterval(c.publish,100);ws.once('close',()=>clearInterval(c.timer));},
   latest:()=>messages.filter(m=>m.type==='state').at(-1)
  };return c;
 }
 async function startCast(c,other,alt=true){
  const after=c.messages.length;(alt?c.alt:c.cast)();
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
 try{
  const a=connect(),b=connect();await a.join();const bw=await b.join();
  a.move(3,3.55,20);b.move(0,3.55,26.5);a.start();b.start();await delay(150);
  await err(a,'field belongs to Yuki',()=>a.field());
  for(const forged of [{kind:'ray'},{damage:999},{center:{x:0,y:0,z:0}},{hero:1},{stun:20}])await err(b,'invalid attack',()=>b.field(forged));
  await err(b,'invalid origin',()=>b.field({x:4}));
  // First field cancels on disconnect, timer stays with the same slot.
  let after=b.messages.length;b.field();const started=await b.wait(m=>m.type==='castStarted'&&m.actor===1,after);
  assert.equal(started.kind,'field');assert.equal(started.windupMs,600);
  await err(b,'ability casting',()=>b.cast());b.ws.close();
  const cancel=await a.wait(m=>m.type==='castResolved'&&m.serial===started.serial);assert.equal(cancel.outcome,'cancelled');assert.equal(cancel.enemyHp,6);
  const c=connect(bw.token);await c.join();c.move(0,3.55,26.5);c.start();await delay(120);
  await err(c,'ability cooling down',()=>c.field());
  await c.wait(m=>m.type==='state'&&m.players.some(p=>p.id===1&&p.basicCooldown===0&&p.fieldCooldown>0&&p.abilityCooldown===0&&p.altAbilityCooldown===0));
  const disk=await startCast(c,a,false);await resolve(c,a,disk.serial,'hit',4,2);
  await c.wait(m=>m.type==='state'&&m.players.some(p=>p.id===1&&p.fieldCooldown===0&&p.basicCooldown===0),c.messages.length);
  // Current enemy target is accepted, rectangle is then fixed in world space.
  after=c.messages.length;c.field();
  const field=await c.wait(m=>m.type==='castStarted'&&m.actor===1,after);assert.deepEqual(field,await a.wait(m=>m.type==='castStarted'&&m.serial===field.serial));
  assert(Math.hypot(field.origin.x-field.center.x,field.origin.z-field.center.z)>3);
  const pending=await c.wait(m=>m.type==='state'&&m.casts.some(v=>v.serial===field.serial));assert.equal(pending.enemy.hp,4);
  const event=await resolve(c,a,field.serial,'hit',2,2);
  assert.deepEqual(event.center,field.center);assert.equal(event.angle,field.angle);
  const stunned=await c.wait(m=>m.type==='state'&&m.enemy.stun>1.8);
  assert.equal(stunned.enemy.windup,0);assert.equal(stunned.enemy.target,null);
  const stuns=c.messages.length;
  await c.wait(m=>m.type==='state'&&m.enemy.stun<.7&&m.enemy.stun>0,stuns);
  for(const m of c.messages.slice(stuns).filter(m=>m.type==='state'&&m.enemy.stun>0)){
   assert.equal(m.enemy.x,stunned.enemy.x);assert.equal(m.enemy.z,stunned.enemy.z);assert.equal(m.enemy.windup,0);
  }
  assert.equal(c.messages.slice(stuns).filter(m=>m.type==='enemyStrike').length,0);
  assert.equal(c.messages.filter(m=>m.type==='castResolved'&&m.serial===field.serial).length,1);
  // Feather is independent and can defeat the stunned enemy.
  const feather=await startCast(c,a,true);assert.equal(feather.kind,'feather');await resolve(c,a,feather.serial,'hit',0,2);
  const dead=await c.wait(m=>m.type==='state'&&m.enemy.hp===0);assert.equal(dead.enemy.stun,0);
  console.log('PASS '+(native?'native packaged':'desktop')+' third field: ownership, forged fields denied, cancellation retained timer, exact fixed center, independent skill timers, host stun (same position/telegraph for both), single HP result');
 }finally{for(const ws of clients)ws.terminate();await h.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
