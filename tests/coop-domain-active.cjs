'use strict';
const assert=require('node:assert/strict');
const {once}=require('node:events');
const WS=require('ws');
const {startHost}=require('../scripts/coop/host.cjs');
const delay=ms=>new Promise(r=>setTimeout(r,ms));
async function main(){
 const native=!!process.env.NATIVE_CP,h=native?await require('../evidence/native-transport.cjs').nativeHost({code:'724851',trainingAi:true}):startHost({port:0,code:'724851',trainingAi:true});
 if(!native)await once(h.server,'listening');
 const url='ws://127.0.0.1:'+h.server.address().port,clients=[];
 function connect(token){
  const ws=new WS(url),messages=[];clients.push(ws);ws.on('message',raw=>messages.push(JSON.parse(raw.toString())));ws.on('error',()=>{});
  const c={ws,messages,seq:0,actionSeq:0,pos:null,timer:null,
   wait:async (pred,after=0)=>{for(let i=0;i<1000;i++){const m=messages.slice(after).find(pred);if(m)return m;await delay(10);}throw Error('timeout '+JSON.stringify(messages.slice(-5)));},
   send:m=>{if(ws.readyState===WS.OPEN)ws.send(JSON.stringify(m));},
   publish:()=>{if(c.pos)c.send({type:'pose',seq:++c.seq,...c.pos,face:Math.PI,pace:0,menu:false,blocked:false});},
   move:(x,y,z)=>{c.pos={x,y,z};c.publish();},
   action:(type,extra={})=>c.send({type,seq:++c.actionSeq,...extra}),
   join:async()=>{if(ws.readyState!==WS.OPEN)await once(ws,'open');c.send({type:'join',version:12,code:'724851',...(token?{token}:{})});const w=await c.wait(m=>m.type==='welcome');c.id=w.id;c.token=w.token;return w;},
   start:()=>{c.timer=setInterval(c.publish,100);ws.once('close',()=>clearInterval(c.timer));},
   latest:()=>messages.filter(m=>m.type==='state').at(-1)
  };return c;
 }

 async function gauge(c){for(let j=1;j<=3;j++){let i=c.messages.length;c.action('attack',{target:0,...c.pos});await c.wait(m=>m.type==='state'&&m.players.some(p=>p.id===c.id&&p.domainCharge===j),i);await c.wait(m=>m.type==='state'&&m.players.some(p=>p.id===c.id&&p.domainCharge===j&&p.basicCooldown===0&&!p.striking),i);}}
 try{
  const a=connect(),b=connect();await a.join();await b.join();
  a.move(-1,3.55,30);b.move(0,3.55,30);a.start();b.start();await delay(150);
  await gauge(b);assert.equal(b.latest().enemy.hp,6);
  // Both independent slots stand in the same host enemy attack radius.
  a.move(-.35,3.94,17.4);b.move(.35,3.94,17.4);await delay(150);
  let i=b.messages.length;b.action('domainStart');const s=await b.wait(m=>m.type==='state'&&m.players.some(p=>p.id===1&&p.prayer?.mode==='domain'),i);
  const pr=s.players.find(p=>p.id===1).prayer;
  const hit=await b.wait(m=>m.type==='enemyStrike'&&m.victims.some(v=>v.id===0),i);
  assert.deepEqual(hit,await a.wait(m=>m.type==='enemyStrike'&&m.serial===hit.serial));
  assert(hit.victims.every(v=>v.id!==1));
  assert.equal(b.latest().players.find(p=>p.id===1).hp,5);
  // Leave the active domain on its normal timeout; zero picks executes the
  // solo's weakest Oath. The same room then returns to ordinary vulnerability.
  const end=await b.wait(m=>m.type==='prayerEffect'&&m.kind==='oath'&&m.serial===pr.serial,i);
  assert.equal(end.pick,0);assert.equal(end.damage,3);assert.equal(end.enemyHp,3);
  assert.deepEqual(end,await a.wait(m=>m.type==='prayerEffect'&&m.kind==='oath'&&m.serial===pr.serial));
  const later=await b.wait(m=>m.type==='enemyStrike'&&m.serial>hit.serial&&m.victims.some(v=>v.id===1),i);
  assert.equal(later.victims.find(v=>v.id===1).hp,4);
  console.log('PASS '+(native?'packaged Android AAR':'desktop')+' active AI domain protection is caster-only, timeout Oath shared, later strike restores vulnerability');
 }finally{for(const ws of clients)ws.terminate();await h.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
