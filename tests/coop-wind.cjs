'use strict';
const assert=require('node:assert/strict');
const {once}=require('node:events');
const WS=require('ws');
const {startHost}=require('../scripts/coop/host.cjs');
const hero=0;
const delay=ms=>new Promise(r=>setTimeout(r,ms));
async function run(){
 const native=!!process.env.NATIVE_CP,h=native?await require('../evidence/native-transport.cjs').nativeHost({code:'724851'}):startHost({port:0,code:'724851'});
 if(!native)await once(h.server,'listening');
 const url='ws://127.0.0.1:'+h.server.address().port,clients=[];
 function connect(token){
  const ws=new WS(url),messages=[];clients.push(ws);ws.on('message',raw=>messages.push(JSON.parse(raw.toString())));ws.on('error',()=>{});
  const c={ws,messages,seq:0,actionSeq:0,pos:null,timer:null,
   wait:async (pred,after=0)=>{for(let i=0;i<2200;i++){const m=messages.slice(after).find(pred);if(m)return m;await delay(10);}throw Error('timeout '+JSON.stringify(messages.slice(Math.max(after,messages.length-6))));},
   send:m=>{if(ws.readyState===WS.OPEN)ws.send(JSON.stringify(m));},
   publish:()=>{if(c.pos)c.send({type:'pose',seq:++c.seq,...c.pos,face:Math.PI,pace:0,menu:false,blocked:false});},
   move:(x,y,z)=>{c.pos={x,y,z};c.publish();},
   wind:(pad,extra={})=>c.send({type:'wind',seq:++c.actionSeq,pad,...extra}),
   attack:(extra={})=>c.send({type:'attack',seq:++c.actionSeq,target:0,...c.pos,...extra}),
   join:async()=>{if(ws.readyState!==WS.OPEN)await once(ws,'open');c.send({type:'join',version:12,code:'724851',...(token?{token}:{})});const w=await c.wait(m=>m.type==='welcome');c.id=w.id;c.token=w.token;return w;},
   start:()=>{c.timer=setInterval(c.publish,100);ws.once('close',()=>clearInterval(c.timer));},
   latest:()=>messages.filter(m=>m.type==='state').at(-1)
  };return c;
 }
 async function start(c,other,step){
  const after=c.messages.length;c.attack();
  const event=await c.wait(m=>m.type==='basicStarted'&&m.actor===c.id,after);
  assert.deepEqual(event,await other.wait(m=>m.type==='basicStarted'&&m.serial===event.serial));
  assert.equal(event.step,step);assert.equal(event.hero,hero);assert.equal(event.length,hero===0?4:3);
  return event;
 }
 async function result(c,other,serial,hp,damage,outcome='hit'){
  const event=await c.wait(m=>m.type==='strike'&&m.serial===serial);
  assert.deepEqual(event,await other.wait(m=>m.type==='strike'&&m.serial===serial));
  assert.equal(event.outcome,outcome);assert.equal(event.enemyHp,hp);assert.equal(event.damage,damage);return event;
 }
 async function err(c,reason,send){const after=c.messages.length;send();await c.wait(m=>m.type==='error'&&m.reason===reason,after);}
 async function ready(c){const after=c.messages.length;await c.wait(m=>m.type==='state'&&m.players.some(p=>p.id===c.id&&p.basicCooldown===0&&!p.striking),after);}
 try{
  const a=connect(),b=connect();await a.join();await b.join();
  a.move(-1.7,3.71,20);b.move(7,3.49,20);a.start();b.start();await delay(140);
  await err(a,'wind unavailable',()=>a.wind(0));
  let hp=6;
  for(let i=0;i<4;i++){const m=await start(a,b,i+1);hp-=[1,1,2,2][i];await result(a,b,m.serial,hp,[1,1,2,2][i]);if(hp>0)await ready(a);}
  await err(a,'wind unavailable',()=>a.wind(0));
  await delay(2250);
  b.move(1.7,3.49,20);await delay(130);
  const state=(c,pred,after=0)=>c.wait(m=>m.type==='state'&&pred(m.wind),after);
  const both=async(pred)=>{const s=await state(a,pred,a.messages.length);const t=await state(b,w=>JSON.stringify(w)===JSON.stringify(s.wind));assert.deepEqual(s.wind,t.wind);return s.wind;};
  await err(a,'invalid wind intent',()=>a.wind(0,{id:1}));
  await err(a,'invalid wind intent',()=>a.wind(0,{openMs:12000}));
  await err(a,'wind unavailable',()=>a.wind(1));
  a.move(-1.7,6.71,20);await delay(150);await err(a,'wind unavailable',()=>a.wind(0));
  a.move(-1.7,3.71,20);await delay(150);
  a.wind(0);await both(w=>w.pads[0]===0&&w.pads[1]===null);
  await err(a,'invalid wind intent',()=>a.send({type:'wind',seq:a.actionSeq,pad:0}));
  await err(a,'wind occupied',()=>a.wind(0));
  // Stale poses cannot retain a charged pad. Restore heartbeat and charge again.
  clearInterval(a.timer);await both(w=>w.pads.every(p=>p===null));a.start();await delay(150);
  a.wind(0);await both(w=>w.pads[0]===0);
  // Leaving the pad releases it. A single actor cannot charge both.
  a.move(1.7,3.49,20);await both(w=>w.pads.every(p=>p===null));
  a.wind(1);await both(w=>w.pads[1]===0);
  a.move(-1.7,3.71,20);await both(w=>w.pads.every(p=>p===null));
  a.wind(0);await both(w=>w.pads[0]===0);
  // Disconnect drops unfinished charge; resume does not inherit it.
  a.ws.close();await state(b,w=>w.pads.every(p=>p===null),b.messages.length);
  const resumed=connect(a.token);await resumed.join();resumed.move(-1.7,3.71,20);resumed.start();await delay(130);
  assert.equal(resumed.latest().wind.openMs,0);
  resumed.wind(0);await state(b,w=>w.pads[0]===0);
  const after=b.messages.length;
  b.wind(1);const opened=await state(b,w=>w.openMs>0,after);
  assert.deepEqual(opened.wind.pads,[0,1]);
  const remote=await state(resumed,w=>w.openMs>0);assert.deepEqual(remote.wind.pads,[0,1]);
  await err(b,'wind unavailable',()=>b.wind(1));
  await state(b,w=>w.openMs===0&&w.pads.every(p=>p===null),b.messages.length);
  console.log('PASS '+(native?'native packaged':'desktop')+' two-person wind relay: only after combat, proximity/owner/replay guards, move/disconnect release, reconnect, identical open and timed reset');
 }finally{for(const ws of clients)ws.terminate();await h.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
