'use strict';
const assert=require('node:assert/strict');
const {once}=require('node:events');
const WS=require('ws');
const {startHost}=require('../scripts/coop/host.cjs');
const delay=ms=>new Promise(r=>setTimeout(r,ms));
async function run(hero){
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
  const a=connect(),b=connect();await a.join();const bw=await b.join();
  const owner=hero===0?a:b,other=hero===0?b:a;
  a.move(-1.7,3.71,20);b.move(hero===0?7:0,3.49,hero===0?20:25);a.start();b.start();await delay(140);
  await err(owner,'invalid attack',()=>owner.attack({step:4}));await err(owner,'invalid attack',()=>owner.attack({combo:4}));
  await err(owner,'invalid attack',()=>owner.attack({damage:999}));await err(owner,'invalid attack',()=>owner.attack({hero:1-hero}));
  await err(owner,'invalid origin',()=>owner.attack({x:-99}));
  const damages=hero===0?[1,1,2,2]:[1,1,2];let hp=6;
  for(let i=0;i<damages.length;i++){
    const m=await start(owner,other,i+1);
    const pending=await other.wait(v=>v.type==='state'&&v.basics.some(p=>p.serial===m.serial));assert.equal(pending.enemy.hp,hp);
    if(i===0&&hero===0){
      await err(owner,'invalid attack',()=>owner.send({type:'attack',seq:owner.actionSeq,target:0,...owner.pos}));
      await err(owner,'attack cooling down',()=>owner.attack());
      await err(owner,'attack cooling down',()=>owner.send({type:'cast',seq:++owner.actionSeq,target:0,...owner.pos}));
    }
    hp-=damages[i];const strike=await result(owner,other,m.serial,hp,damages[i]);assert.equal(strike.step,i+1);
    assert.equal(owner.messages.filter(v=>v.type==='strike'&&v.serial===m.serial).length,1);
    if(hp>0)await ready(owner);
  }
  if(hero===0){
    assert.equal(hp,0);await other.wait(v=>v.type==='state'&&v.enemy.hp===0&&v.basics.length===0);
    await err(owner,'enemy defeated',()=>owner.attack());
  }else{
    assert.equal(hp,2);
    // Wait beyond the last chain window: next valid press must reset to 1,
    // and does not inherit the previous finisher damage.
    await delay(1300);
    const reset=await start(owner,other,1);await result(owner,other,reset.serial,1,1);await ready(owner);
    // Disconnect a started second shot; the other real client sees a
    // cancelled event, HP stays 1, and reconnect retains health/cooldown
    // while starting a fresh chain.
    const pending=await start(owner,other,2);owner.ws.close();
    const cancelled=await other.wait(m=>m.type==='strike'&&m.serial===pending.serial);
    assert.equal(cancelled.outcome,'cancelled');assert.equal(cancelled.enemyHp,1);assert.equal(cancelled.damage,0);
    const resumed=connect(bw.token);await resumed.join();resumed.move(0,3.49,25);resumed.start();await ready(resumed);
    const final=await start(resumed,other,1);await result(resumed,other,final.serial,0,1);
  }
  console.log('PASS '+(native?'native packaged':'desktop')+' '+(hero===0?'Lissa 4-step melee chain':'Yuki 3-step medium chain + reset + disconnect cancellation')+', host impact/damage/ownership/pending/replay/cooldown');
 }finally{for(const ws of clients)ws.terminate();await h.close();}
}
run(0).then(()=>run(1)).catch(e=>{console.error(e);process.exitCode=1;});
