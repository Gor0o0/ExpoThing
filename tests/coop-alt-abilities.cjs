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
 async function ready(c){const after=c.messages.length;await c.wait(m=>m.type==='state'&&m.players.some(p=>p.id===c.id&&p.altAbilityCooldown===0&&!p.casting),after);}
 try{
  const a=connect(),b=connect();await a.join();const bw=await b.join();
  a.move(0,3.55,26.5);b.move(0,3.55,26.5);a.start();b.start();await delay(150);
  await err(a,'ability out of range',()=>a.alt()); // 9.5m > charged cut
  for(const forged of [{hero:0},{kind:'charged'},{damage:999},{radius:99},{center:{x:0,y:3.9,z:17}},{cooldown:0}])await err(b,'invalid attack',()=>b.alt(forged));
  await err(b,'invalid origin',()=>b.alt({x:4}));
  // Alternate skill cannot overlap either first skill or basic, and
  // a disconnected slot retains the independent per-skill timer.
  const interrupted=await startCast(b,a);assert.equal(interrupted.kind,'feather');assert.equal(interrupted.windupMs,600);
  await err(b,'ability casting',()=>b.cast());
  await err(b,'ability casting',()=>b.alt());
  await err(b,'ability casting',()=>b.send({type:'attack',seq:++b.actionSeq,target:0,...b.pos}));
  b.ws.close();
  const cancelled=await a.wait(m=>m.type==='castResolved'&&m.serial===interrupted.serial);
  assert.equal(cancelled.outcome,'cancelled');assert.equal(cancelled.enemyHp,6);assert.equal(cancelled.damage,0);
  const resumed=connect(bw.token);await resumed.join();resumed.move(0,3.55,26.5);resumed.start();await delay(100);
  await err(resumed,'ability cooling down',()=>resumed.alt());
  await resumed.wait(m=>m.type==='state'&&m.players.some(p=>p.id===1&&p.basicCooldown===0&&p.altAbilityCooldown>0&&p.abilityCooldown===0));
  const disk=await startCast(resumed,a,false);assert.equal(disk.kind,'ray');
  const pending=await a.wait(m=>m.type==='state'&&m.casts.some(c=>c.serial===disk.serial));assert.equal(pending.enemy.hp,6);
  await resolve(resumed,a,disk.serial,'hit',4,2);
  // Charged cut locks its line from the accepted origin; movement of
  // the enemy must not drag the committed world-space effect.
  a.move(0,3.55,20);await delay(120);
  const cut=await startCast(a,resumed);assert.equal(cut.kind,'charged');assert.equal(cut.windupMs,525);
  const moved=await a.wait(m=>m.type==='state'&&m.casts.some(c=>c.serial===cut.serial)&&Math.hypot(m.enemy.x-cut.center.x,m.enemy.z-cut.center.z)>.02);
  assert.deepEqual(moved.casts.find(c=>c.serial===cut.serial).center,cut.center);
  assert.deepEqual(moved.casts.find(c=>c.serial===cut.serial).origin,cut.origin);
  assert.equal(moved.casts.find(c=>c.serial===cut.serial).angle,cut.angle);
  await resolve(a,resumed,cut.serial,'hit',2,2);
  assert.equal(a.messages.filter(m=>m.type==='castResolved'&&m.serial===cut.serial).length,1);
  // Feather is allowed independently while Disk still cools; follows
  // the same tracked moving spirit until a single authoritative impact.
  await ready(resumed);
  await a.wait(m=>m.type==='state'&&m.players.some(p=>p.id===a.id&&p.motion===null)&&m.enemy.hp===2);
  a.move(3.2,3.55,20);await delay(80);
  const feather=await startCast(resumed,a);assert.equal(feather.kind,'feather');
  const tracking=await resumed.wait(m=>m.type==='state'&&m.casts.some(c=>c.serial===feather.serial&&Math.hypot(c.center.x-feather.center.x,c.center.z-feather.center.z)>.02));
  assert.deepEqual(tracking.casts.find(c=>c.serial===feather.serial).center,{x:tracking.enemy.x,y:tracking.enemy.y,z:tracking.enemy.z});
  await resolve(resumed,a,feather.serial,'hit',0,2);
  assert.equal(a.messages.filter(m=>m.type==='castResolved'&&m.serial===feather.serial).length,1);
  await err(resumed,'enemy defeated',()=>resumed.alt());
  console.log('PASS '+(native?'native packaged':'desktop')+' alternate skills: independent timers, no forged hero/geometry, fixed charged corridor, target-tracking Feather, no overlap, disconnect cancellation and unique shared damage');
 }finally{for(const ws of clients)ws.terminate();await h.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
