'use strict';
const assert=require('node:assert/strict');
const {once}=require('node:events');
const WS=require('ws');
const {startHost}=require('../scripts/coop/host.cjs');
const {trainingGround,chargeTravel}=require('../src/game/coopRoom.ts');
const delay=ms=>new Promise(r=>setTimeout(r,ms));
async function main(){
 const native=!!process.env.NATIVE_CP,h=native?await require('../evidence/native-transport.cjs').nativeHost({code:'724851',trainingAi:false}):startHost({port:0,code:'724851',trainingAi:false});
 if(!native)await once(h.server,'listening');
 const url='ws://127.0.0.1:'+h.server.address().port,clients=[];
 function connect(token){
  const ws=new WS(url),messages=[];clients.push(ws);ws.on('message',raw=>messages.push(JSON.parse(raw.toString())));ws.on('error',()=>{});
  const c={ws,messages,seq:0,actions:0,timer:null,pos:null,
    wait:async (pred,after=0)=>{for(let i=0;i<1200;i++){const m=messages.slice(after).find(pred);if(m)return m;await delay(10);}throw Error('timeout '+JSON.stringify(messages.slice(-5)));},
    send:m=>{if(ws.readyState===WS.OPEN)ws.send(JSON.stringify(m));},
    pose:(p=c.pos,extra={})=>{if(p)c.send({type:'pose',seq:++c.seq,...p,face:Math.PI,pace:0,menu:false,blocked:false,...extra});},
    move:(x,z,y=trainingGround(x,z))=>{c.pos={x,y,z};c.pose();},
    start:()=>{c.timer=setInterval(()=>c.pose(c.pos,c.ack?{motionAck:c.ack}:{}),100);ws.once('close',()=>clearInterval(c.timer));},
    alt:extra=>c.send({type:'castAlt',seq:++c.actions,target:0,...c.pos,...extra}),
    latest:()=>messages.filter(m=>m.type==='state').at(-1),
    own:()=>c.latest()?.players.find(p=>p.id===c.id),
    join:async()=>{if(ws.readyState!==WS.OPEN)await once(ws,'open');c.send({type:'join',version:12,code:'724851',...(token?{token}:{})});const w=await c.wait(m=>m.type==='welcome');c.id=w.id;c.token=w.token;return w;}
  };return c;
 }
 const pick=p=>({x:p.x,y:p.y,z:p.z});
 const approx=(a,b,tol=1e-5)=>assert(Math.abs(a-b)<tol,`${a} vs ${b}`);
 try{
  const a=connect(),b=connect();const aw=await a.join();await b.join();a.move(0,20);b.move(3,20);a.start();b.start();await delay(150);
  a.alt();const start=await a.wait(m=>m.type==='castStarted'&&m.actor===0);
  assert.equal(start.kind,'charged');assert.deepEqual(start,await b.wait(m=>m.type==='castStarted'&&m.serial===start.serial));
  const moving=await b.wait(m=>m.type==='state'&&m.players.some(p=>p.id===0&&p.motion?.elapsedMs>300&&p.motion.elapsedMs<525));
  const m=moving.players.find(p=>p.id===0);assert(m.z<20&&m.z>17.5&&Math.abs(m.x)<1e-8);assert.equal(m.motion.serial,start.serial);
  // Spoofed location and premature ack are heartbeat only; both see the
  // same trajectory, while the independent partner stays at its own pose.
  a.pos={x:50,y:30,z:50};
  a.pose(a.pos,{motionAck:start.serial,face:0,pace:18});
  const r=await a.wait(v=>v.type==='castResolved'&&v.serial===start.serial);
  assert.deepEqual(r,await b.wait(v=>v.type==='castResolved'&&v.serial===start.serial));
  assert.equal(r.enemyHp,4);assert.equal(r.damage,2);
  approx(r.impactOrigin.z,20-chargeTravel(525));approx(r.impactOrigin.x,0);
  const completed=await b.wait(v=>v.type==='state'&&v.players.some(p=>p.id===0&&p.motion?.done));
  const end=completed.players.find(p=>p.id===0);
  approx(end.z,17.8);approx(end.y,trainingGround(0,17.8));assert(end.motion.done);
  assert.equal(completed.players.find(p=>p.id===1).x,3);
  assert.deepEqual((await a.wait(v=>v.type==='state'&&v.revision===completed.revision)).players,completed.players);
  a.pose(pick(end),{motionAck:start.serial+1});await delay(150);
  assert(a.own().motion?.done);assert.deepEqual(pick(a.own()),pick(end));
  // Right serial with wrong coordinates still cannot release.
  a.pose(a.pos,{motionAck:start.serial});await delay(150);assert(a.own().motion?.done);
  a.pos=pick(end);a.ack=start.serial;a.pose(a.pos,{motionAck:start.serial});
  const ack=await b.wait(v=>v.type==='state'&&v.revision>completed.revision&&v.players.some(p=>p.id===0&&p.motion===null));
  assert.deepEqual(pick(ack.players.find(p=>p.id===0)),pick(end));
  await delay(120);assert.deepEqual(pick(a.own()),pick(end));
  await a.wait(v=>v.type==='state'&&v.players.some(p=>p.id===0&&p.altAbilityCooldown===0),a.messages.length);
  // A disconnect during the next real motion stops it and preserves the
  // canonical partial position; reconnect cannot resume a stale attack.
  a.move(2.9,20);await delay(120);a.alt();
  const next=await a.wait(v=>v.type==='castStarted'&&v.serial!==start.serial&&v.actor===0);
  await b.wait(v=>v.type==='state'&&v.players.some(p=>p.id===0&&p.motion?.serial===next.serial&&p.motion.elapsedMs>300&&p.motion.elapsedMs<525));
  a.ws.close();
  const cancelled=await b.wait(v=>v.type==='castResolved'&&v.serial===next.serial);
  assert.equal(cancelled.outcome,'cancelled');assert.equal(cancelled.enemyHp,4);
  const gone=await b.wait(v=>v.type==='state'&&v.players.some(p=>p.id===0&&!p.connected));
  const saved=gone.players.find(p=>p.id===0);assert.equal(saved.motion,null);assert(saved.z<20);
  const resumed=connect(aw.token);const w=await resumed.join();assert.deepEqual(pick(w.pose),pick(saved));
  resumed.pos=pick(w.pose);resumed.start();await delay(120);
  assert(resumed.own().altAbilityCooldown>0);
  await resumed.wait(v=>v.type==='state'&&v.players.some(p=>p.id===0&&p.altAbilityCooldown===0),resumed.messages.length);
  // Outside the validated patch no speculative physics: the old anchored
  // cut still works and reports identical start and impact point.
  resumed.move(0,23,3.55);await delay(120);resumed.alt();
  const outside=await resumed.wait(v=>v.type==='castStarted'&&v.serial!==next.serial);
  const result=await resumed.wait(v=>v.type==='castResolved'&&v.serial===outside.serial);
  assert.deepEqual(result.origin,result.impactOrigin);assert.equal(result.enemyHp,2);assert.equal(resumed.own().motion,null);
  console.log('PASS '+(native?'native packaged':'desktop')+' host-owned charged lunge, exact impact clock and path, forged transform/early+wrong ACK ignored, canonical release, independent partner, cancel/reconnect and anchored fallback');
 }finally{for(const ws of clients)ws.terminate();await h.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
