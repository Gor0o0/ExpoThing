'use strict';
const assert=require('node:assert/strict');
const {once}=require('node:events');
const WS=require('ws');
const {startHost}=require('../scripts/coop/host.cjs');
const {trainingGround,RESCUE_HP}=require('../src/game/coopRoom.ts');
const delay=ms=>new Promise(r=>setTimeout(r,ms));
async function main(){
 const native=!!process.env.NATIVE_CP,h=native?await require('../evidence/native-transport.cjs').nativeHost({code:'724851',trainingAi:true}):startHost({port:0,code:'724851',trainingAi:true});
 if(!native)await once(h.server,'listening');
 const clients=[],url='ws://127.0.0.1:'+h.server.address().port;
 function connect(){
  const ws=new WS(url),messages=[];clients.push(ws);ws.on('message',raw=>messages.push(JSON.parse(raw.toString())));ws.on('error',()=>{});
  const c={ws,messages,seq:0,seqAction:0,pos:null,timer:null,
   wait:async (pred,after=0)=>{for(let i=0;i<1800;i++){const m=messages.slice(after).find(pred);if(m)return m;await delay(10);}throw Error('timeout '+JSON.stringify(messages.slice(-5)));},
   send:m=>{if(ws.readyState===WS.OPEN)ws.send(JSON.stringify(m));},
   pose:()=>{if(c.pos)c.send({type:'pose',seq:++c.seq,...c.pos,face:Math.PI,pace:0,menu:false,blocked:false});},
   move:(x,z)=>{c.pos={x,y:trainingGround(x,z),z};c.pose();},
   action:(type,extra={})=>c.send({type,seq:++c.seqAction,...extra}),
   join:async()=>{if(ws.readyState!==WS.OPEN)await once(ws,'open');c.send({type:'join',version:12,code:'724851'});const w=await c.wait(m=>m.type==='welcome');c.id=w.id;return w;},
   start:()=>{c.timer=setInterval(c.pose,100);ws.once('close',()=>clearInterval(c.timer));}
  };return c;
 }
 const player=(m,id)=>m.players.find(p=>p.id===id);
 try{
  const a=connect(),b=connect();await a.join();await b.join();a.move(0,17);b.move(0,25);a.start();b.start();
  const down=await b.wait(m=>m.type==='state'&&player(m,0)?.hp===0);
  assert.equal(player(down,1).hp,5);assert.deepEqual((await a.wait(m=>m.type==='state'&&m.revision===down.revision)).players,down.players);
  let i=b.messages.length;b.action('rescue',{target:0,hp:5});await b.wait(m=>m.type==='error'&&m.reason==='invalid rescue intent',i);
  i=b.messages.length;b.action('rescue');await b.wait(m=>m.type==='error'&&m.reason==='rescue unavailable',i);
  // Real battle actions from actual ranged Yuki, no injected enemy progress.
  for(const [kind,hp] of [['cast',4],['castAlt',2],['castField',0]]){
   i=b.messages.length;b.action(kind,{target:0,...b.pos});
   const resolved=await b.wait(m=>m.type==='castResolved'&&m.enemyHp===hp,i);
   await b.wait(m=>m.type==='state'&&player(m,1).basicCooldown===0&&!player(m,1).casting,b.messages.indexOf(resolved)+1);
  }
  b.move(.4,17);await delay(160);i=b.messages.length;b.action('rescue');
  const first=await b.wait(m=>m.type==='state'&&m.rescue?.actor===1,i);assert.equal(player(first,0).hp,0);
  b.move(.8,17);
  await b.wait(m=>m.type==='state'&&m.revision>first.revision&&m.rescue===null,i);
  b.move(.4,17);await delay(160);i=b.messages.length;b.action('rescue');
  const active=await a.wait(m=>m.type==='state'&&m.revision>first.revision&&m.rescue?.actor===1&&m.rescue.remainingMs<=900);
  assert.deepEqual((await b.wait(m=>m.type==='state'&&m.revision===active.revision)).rescue,active.rescue);
  assert.equal(player(active,0).hp,0);
  const completed=await b.wait(m=>m.type==='state'&&m.revision>active.revision&&m.rescue===null&&player(m,0).hp===RESCUE_HP,i);
  assert.deepEqual((await a.wait(m=>m.type==='state'&&m.revision===completed.revision)).players,completed.players);
  const pick=p=>({x:p.x,y:p.y,z:p.z});assert.deepEqual(pick(player(completed,0)),pick(player(down,0)));assert.equal(completed.enemy.hp,0);
  i=b.messages.length;b.action('rescue');await b.wait(m=>m.type==='error'&&m.reason==='rescue unavailable',i);
  // The downed client can move again, but the other slot cannot control it.
  a.move(-1,17);await b.wait(m=>m.type==='state'&&m.revision>completed.revision&&player(m,0).x===-1&&player(m,0).hp===RESCUE_HP);
  console.log('PASS '+(native?'packaged native AAR':'desktop')+' independent connected players, actual enemy KO, real shared win, cancelled rescue, shared progress, revived partner exactly 2HP and same position, movement restored, forged/far/healthy rejected');
 }finally{for(const ws of clients)ws.terminate();await h.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
