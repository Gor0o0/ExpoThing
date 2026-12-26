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
  const c={ws,messages,seq:0,attackSeq:0,pos:null,timer:null,
   wait:async (pred,after=0)=>{for(let i=0;i<1000;i++){const m=messages.slice(after).find(pred);if(m)return m;await delay(10);}throw Error('timeout '+JSON.stringify(messages.slice(Math.max(after,messages.length-6))));},
   send:m=>{if(ws.readyState===WS.OPEN)ws.send(JSON.stringify(m));},
   publish:()=>{if(c.pos)c.send({type:'pose',seq:++c.seq,...c.pos,face:Math.PI,pace:0,menu:false,blocked:false});},
   move:(x,y,z)=>{c.pos={x,y,z};c.publish();},
   join:async()=>{if(ws.readyState!==WS.OPEN)await once(ws,'open');c.send({type:'join',version:12,code:'724851',...(token?{token}:{})});const w=await c.wait(m=>m.type==='welcome');c.id=w.id;c.token=w.token;return w;},
   start:()=>{c.timer=setInterval(c.publish,100);ws.once('close',()=>clearInterval(c.timer));},
   latest:()=>messages.filter(m=>m.type==='state').at(-1)
  };return c;
 }
 async function same(a,b,pred,afterA=0){const s=await a.wait(m=>m.type==='state'&&pred(m),afterA);const t=await b.wait(m=>m.type==='state'&&m.revision===s.revision);assert.deepEqual(s,t);return s;}
 async function strike(a,b,afterA,pred=()=>true){
  const m=await a.wait(v=>v.type==='enemyStrike'&&pred(v),afterA);
  const n=await b.wait(v=>v.type==='enemyStrike'&&v.serial===m.serial);
  assert.deepEqual(m,n);return m;
 }
 const hp=(s,id)=>s.players.find(p=>p.id===id)?.hp;
 try{
  const a=connect(),b=connect();const aw=await a.join();await b.join();
  a.move(0,3.55,20);b.move(7,3.55,20);a.start();b.start();
  const moving=await same(a,b,s=>s.enemy.z>17.15);assert(moving.enemy.target===0);
  const telegraph=await same(a,b,s=>s.enemy.windup>.4);
  const fixed={x:telegraph.enemy.x,z:telegraph.enemy.z};const after=a.messages.length;
  a.move(-6,3.6,20);
  const miss=await strike(a,b,after);assert.equal(miss.victims.length,0);assert.equal(miss.origin.x,fixed.x);assert.equal(miss.origin.z,fixed.z);
  await same(a,b,s=>hp(s,0)===5&&hp(s,1)===5);
  const e=a.latest().enemy;a.move(e.x+.3,e.y,e.z);b.move(7,3.55,20);
  const before=a.messages.length;
  const hit=await strike(a,b,before,m=>m.victims.some(v=>v.id===0));assert.deepEqual(hit.victims,[{id:0,hp:4}]);
  await same(a,b,s=>hp(s,0)===4&&hp(s,1)===5,before);
  const forged=a.messages.length;a.send({type:'pose',seq:++a.seq,...a.pos,face:0,pace:0,hp:5,menu:false,blocked:false});
  await a.wait(m=>m.type==='error'&&m.reason==='invalid pose',forged);
  const menu=a.messages.length;a.send({type:'pose',seq:++a.seq,...a.pos,face:0,pace:0,menu:true,blocked:false});
  await a.wait(m=>m.type==='error'&&m.reason==='in combat',menu);
  const near=a.latest().enemy;b.move(near.x-.3,near.y,near.z);
  const pairAfter=a.messages.length;
  const pair=await strike(a,b,pairAfter,m=>m.victims.length===2);
  assert.deepEqual(pair.victims,[{id:0,hp:3},{id:1,hp:4}]);
  await same(a,b,s=>hp(s,0)===3&&hp(s,1)===4,pairAfter);
  a.ws.close();
  await b.wait(m=>m.type==='state'&&m.players.some(p=>p.id===0&&!p.connected&&p.hp===3));
  const e2=b.latest().enemy;b.move(e2.x+.1,e2.y,e2.z);
  const offlineAfter=b.messages.length;
  const offline=await b.wait(m=>m.type==='enemyStrike'&&m.victims.some(v=>v.id===1),offlineAfter);
  assert.deepEqual(offline.victims,[{id:1,hp:3}]);
  b.move(0,3.49,25);
  const resumed=connect(aw.token);const rw=await resumed.join();assert.equal(rw.pose.hp,3);
  resumed.move(-7,3.5,20);resumed.start();
  // Fresh medium-range guest defeats the moving/returning enemy; no
  // additional attack after defeat, no local client can resuscitate HP.
  for(let i=1;i<=6;i++){
    b.move(0,3.49,25);
    await b.wait(m=>m.type==='state'&&m.players.some(p=>p.id===1&&p.z===25&&p.basicCooldown===0&&!p.striking),b.messages.length);
    const afterB=b.messages.length;b.send({type:'attack',seq:++b.attackSeq,target:0,...b.pos});
    const result=await b.wait(m=>m.type==='strike'&&m.actor===1,afterB);assert(result.hit);assert.equal(result.enemyHp,6-i);
    await resumed.wait(m=>m.type==='strike'&&m.serial===result.serial);
    await delay(1120);
  }
  const dead=await same(b,resumed,s=>s.enemy.hp===0);
  const count=b.messages.filter(m=>m.type==='enemyStrike').length;
  await delay(1600);
  assert.equal(b.messages.filter(m=>m.type==='enemyStrike').length,count);
  assert.equal(b.latest().enemy.x,dead.enemy.x);assert.equal(b.latest().enemy.z,dead.enemy.z);assert.equal(b.latest().enemy.windup,0);
  console.log('PASS '+(native?'native packaged':'desktop')+' active shared foe: host motion and fixed telegraph identical on both clients; moving out avoids hit; host-owned single and dual HP damage; forged heal/menu rejected; disconnected player immune and reconnect preserves HP; defeated foe stops attacks');
 }finally{for(const ws of clients)ws.terminate();await h.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
