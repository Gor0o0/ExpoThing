'use strict';
const assert=require('node:assert/strict');
const {once}=require('node:events');
const WS=require('ws');
const {startHost}=require('../scripts/coop/host.cjs');
const delay=ms=>new Promise(r=>setTimeout(r,ms));
async function main(){
 const native=!!process.env.NATIVE_CP,h=native?await require('../evidence/native-transport.cjs').nativeHost({code:'724851',trainingAi:false}):startHost({port:0,code:'724851',trainingAi:false});
 if(!native)await once(h.server,'listening');
 const url='ws://127.0.0.1:'+h.server.address().port,clients=[];
 function connect(token){
  const ws=new WS(url),messages=[];clients.push(ws);
  ws.on('message',raw=>messages.push(JSON.parse(raw.toString())));ws.on('error',()=>{});
  return {ws,messages,seq:0,attackSeq:0,send:m=>ws.send(JSON.stringify(m)),
   wait:async (pred,after=0)=>{for(let i=0;i<500;i++){const m=messages.slice(after).find(pred);if(m)return m;await delay(5);}throw Error('timeout '+JSON.stringify(messages.slice(after)));},
   join:async()=>{if(ws.readyState!==WS.OPEN)await once(ws,'open');ws.send(JSON.stringify({type:'join',version:12,code:'724851',...(token?{token}:{})}));}};
 }
 const err=(c,reason,send)=>{const after=c.messages.length;send();return c.wait(m=>m.type==='error'&&m.reason===reason,after);};
 async function pose(c,x,y,z,extra={}){
  await delay(40);const seq=++c.seq,after=c.messages.length;
  c.send({type:'pose',seq,x,y,z,face:Math.PI,pace:0,menu:false,blocked:false,...extra});
  await c.wait(m=>m.type==='state'&&m.players.some(p=>p.id===c.id&&p.x===x&&p.y===y&&p.z===z&&p.menu===!!extra.menu),after);
 }
 function attack(c,x,y,z,extra={}){c.send({type:'attack',seq:++c.attackSeq,target:0,x,y,z,...extra});}
 async function receiveStrike(c,other,x,y,z,hp,hit){
  const ca=c.messages.length,oa=other.messages.length;attack(c,x,y,z);
  const a=await c.wait(m=>m.type==='strike'&&m.actor===c.id,ca),b=await other.wait(m=>m.type==='strike'&&m.actor===c.id,oa);
  assert.deepEqual(a,b);assert.equal(a.hit,hit);assert.equal(a.enemyHp,hp);assert.equal(a.origin.x,x);assert.equal(a.origin.z,z);
  await c.wait(m=>m.type==='state'&&m.enemy.hp===hp,ca);await other.wait(m=>m.type==='state'&&m.enemy.hp===hp,oa);
  return a;
 }
 try{
  const a=connect(),b=connect();await a.join();const aw=await a.wait(m=>m.type==='welcome');a.id=aw.id;await b.join();const bw=await b.wait(m=>m.type==='welcome');b.id=bw.id;
  assert.equal((await a.wait(m=>m.type==='state'&&m.players.length===2)).enemy.hp,6);
  await pose(a,-1.7,3.71,20);await pose(b,0,3.49,25);
  await err(a,'invalid attack',()=>attack(a,-1.7,3.71,20,{target:1}));
  await err(a,'invalid attack',()=>attack(a,-1.7,3.71,20,{damage:999}));
  await err(a,'invalid origin',()=>attack(a,0,3.935,17));
  await pose(a,-12,3.71,20);
  await receiveStrike(a,b,-12,3.71,20,6,false);
  await pose(b,0,3.49,25);
  await receiveStrike(b,a,0,3.49,25,5,true); // Yuki range
  await err(b,'invalid attack',()=>b.send({type:'attack',seq:b.attackSeq,target:0,x:0,y:3.49,z:25}));
  await err(b,'in combat',()=>b.send({type:'pose',seq:++b.seq,x:0,y:3.49,z:25,face:0,pace:0,menu:true,blocked:false}));
  await err(b,'select only own hero in safe menu',()=>b.send({type:'select',hero:0}));
  await delay(1750);
  await pose(a,-1.7,3.71,20);await receiveStrike(a,b,-1.7,3.71,20,4,true);
  await pose(b,0,10,25);await receiveStrike(b,a,0,10,25,4,false); // vertical miss
  await delay(1750);
  await pose(a,-1.7,3.71,20);await receiveStrike(a,b,-1.7,3.71,20,3,true);
  await pose(b,0,3.49,25);await receiveStrike(b,a,0,3.49,25,2,true);
  await delay(1750);
  await pose(a,-1.7,3.71,20);await receiveStrike(a,b,-1.7,3.71,20,1,true);
  await delay(1750);
  await pose(a,-1.7,3.71,20);await pose(b,0,3.49,25);
  const aa=a.messages.length,bb=b.messages.length;
  attack(a,-1.7,3.71,20);attack(b,0,3.49,25);
  await a.wait(m=>m.type==='state'&&m.enemy.hp===0,aa);await b.wait(m=>m.type==='state'&&m.enemy.hp===0,bb);
  const strikes=a.messages.slice(aa).filter(m=>m.type==='strike'&&m.hit);assert.equal(strikes.length,1);assert.equal(strikes[0].enemyHp,0);
  const loser=strikes[0].actor===0?b:a;await loser.wait(m=>m.type==='strike'&&m.actor===loser.id&&m.outcome==='cancelled');
  a.ws.close();await b.wait(m=>m.type==='state'&&m.players.some(p=>p.id===0&&!p.connected));
  const resumed=connect(aw.token);await resumed.join();const rw=await resumed.wait(m=>m.type==='welcome');assert.equal(rw.id,0);
  await resumed.wait(m=>m.type==='state'&&m.enemy.hp===0);
  assert.equal((await resumed.wait(m=>m.type==='state')).enemy.maxHp,6);
  console.log('PASS '+(native?'native packaged':'desktop')+' shared PvE: independent real clients, one host-owned HP, target/origin/damage spoof rejection, hero ranges, vertical miss, replay/cooldown/menu guards, simultaneous final hit exactly once, reconnect preserves defeat');
 }finally{for(const ws of clients)ws.terminate();await h.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
