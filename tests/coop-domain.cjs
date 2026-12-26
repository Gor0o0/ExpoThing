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
 async function err(c,reason,send){const after=c.messages.length;send();await c.wait(m=>m.type==='error'&&m.reason===reason,after);}
 try{
  const a=connect(),b=connect();await a.join();const w=await b.join();
  a.move(-1.7,3.71,20);b.move(0,3.55,30);a.start();b.start();await delay(150);
  await err(a,'prayer unavailable',()=>a.action('domainStart'));
  await err(b,'prayer unavailable',()=>b.action('domainStart'));
  await gauge(b);assert.equal(b.latest().enemy.hp,6);
  b.move(0,3.55,24);await delay(150);
  await err(b,'invalid prayer intent',()=>b.action('domainStart',{damage:20}));
  let i=b.messages.length;b.action('domainStart');const s=await b.wait(m=>m.type==='state'&&m.players.some(p=>p.id===1&&p.prayer?.mode==='domain'),i);
  const serial=s.players.find(p=>p.id===1).prayer.serial;b.ws.close();
  const cancel=await a.wait(m=>m.type==='prayerEffect'&&m.kind==='cancelled'&&m.serial===serial);assert.equal(cancel.enemyHp,6);
  const c=connect(w.token);await c.join();c.move(0,3.55,30);c.start();await delay(150);
  assert.equal(c.latest().players.find(p=>p.id===1).domainCharge,0);assert.equal(c.latest().players.find(p=>p.id===1).prayer,null);
  await err(c,'prayer unavailable',()=>c.action('domainStart'));
  await c.wait(m=>m.type==='state'&&m.players.some(p=>p.id===1&&p.basicCooldown===0&&!p.prayer));
  await gauge(c);c.move(0,3.55,24);await delay(150);
  i=c.messages.length;c.action('domainStart');
  const start=await c.wait(m=>m.type==='state'&&m.players.some(p=>p.id===1&&p.prayer?.mode==='domain'),i);
  const pr=start.players.find(p=>p.id===1).prayer;
  assert.equal(pr.picks.length,0);assert.equal(start.players.find(p=>p.id===1).domainCharge,0);assert.equal(start.players.find(p=>p.id===1).prayerGauge,0);
  assert.deepEqual(pr,(await a.wait(m=>m.type==='state'&&m.revision===start.revision)).players.find(p=>p.id===1).prayer);
  await err(c,'prayer unavailable',()=>c.action('prayerStart'));
  for(let n=0;n<3;n++){
   await c.wait(m=>m.type==='state'&&m.players.some(p=>p.id===1&&p.prayer?.readyMs===0&&p.prayer?.picks.length===n),i);
   c.action('prayerPick',{color:n});const ripple=await c.wait(m=>m.type==='prayerEffect'&&m.kind==='ripple'&&m.pick===n+1&&m.serial===pr.serial);
   assert.deepEqual(ripple,await a.wait(m=>m.type==='prayerEffect'&&m.kind==='ripple'&&m.pick===n+1&&m.serial===pr.serial));assert.equal(ripple.enemyHp,5-n);
   assert.equal(ripple.mode,'domain');assert.deepEqual(ripple.center,pr.center);
  }
  const finish=await c.wait(m=>m.type==='prayerEffect'&&m.kind==='oath'&&m.serial===pr.serial);
  assert.deepEqual(finish,await a.wait(m=>m.type==='prayerEffect'&&m.kind==='oath'&&m.serial===pr.serial));assert.equal(finish.enemyHp,0);assert.equal(finish.damage,3);assert.deepEqual(finish.center,pr.center);
  await delay(350);assert.equal(c.messages.filter(m=>m.type==='prayerEffect'&&m.kind==='oath'&&m.serial===pr.serial).length,1);
  assert.equal(c.latest().enemy.hp,0);assert.equal(a.latest().enemy.hp,0);
  console.log('PASS '+(native?'packaged Android AAR':'desktop')+' two-client Domain, fixed target, three ordered choices and one Oath, shared defeat, forgery and reconnect cancellation');
 }finally{for(const ws of clients)ws.terminate();await h.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
