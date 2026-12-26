'use strict';
const assert=require('node:assert/strict');
const {once}=require('node:events');
const WS=require('ws');
const {startHost}=require('../scripts/coop/host.cjs');
const {jumpGround,jumpPoint,JUMP_MS}=require('../src/game/coopRoom.ts');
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
    pose:(p=c.pos,extra={})=>{if(p)c.send({type:'pose',seq:++c.seq,...p,face:c.face??0,pace:c.pace??0,menu:false,blocked:false,...extra});},
    move:(x,z,y=jumpGround(x,z))=>{c.pos={x,y,z};c.pose();},
    start:()=>{c.timer=setInterval(()=>c.pose(c.pos,c.ack?{jumpAck:c.ack}:{}),100);ws.once('close',()=>clearInterval(c.timer));},
    jump:extra=>c.send({type:'jumpStart',seq:++c.actions,...extra}),
    latest:()=>messages.filter(m=>m.type==='state').at(-1),
    own:()=>c.latest()?.players.find(p=>p.id===c.id),
    join:async()=>{if(ws.readyState!==WS.OPEN)await once(ws,'open');c.send({type:'join',version:12,code:'724851',...(token?{token}:{})});const w=await c.wait(m=>m.type==='welcome');c.id=w.id;c.token=w.token;return w;}
  };return c;
 }
 const pick=p=>({x:p.x,y:p.y,z:p.z});
 const approx=(a,b,tol=1e-5)=>assert(Math.abs(a-b)<tol,`${a} vs ${b}`);
 try{
  const a=connect(),b=connect();await a.join();await b.join();a.move(-2.6,21.5);b.move(-12.5,29.5);a.start();b.start();await delay(150);
  a.jump({x:0});await a.wait(m=>m.type==='error'&&m.reason==='invalid jump intent');
  a.move(-2.6,21.5,7);await delay(140);let after=a.messages.length;a.jump();await a.wait(m=>m.type==='error'&&m.reason==='jump unavailable',after);
  a.move(-1,26.5);await delay(140);after=a.messages.length;a.jump();await a.wait(m=>m.type==='error'&&m.reason==='jump unavailable',after);
  a.pace=4;a.move(-2.6,21.5);await delay(140);after=a.messages.length;a.jump();
  const first=await b.wait(m=>m.type==='state'&&m.players.some(p=>p.id===0&&p.jump&&!p.jump.done));
  const jp=first.players.find(p=>p.id===0).jump;
  const serial=jp.serial;
  a.pos={x:50,y:30,z:50};a.pose(a.pos,{jumpAck:serial,face:0,pace:18});after=a.messages.length;a.jump();
  await a.wait(m=>m.type==='error'&&m.reason==='jump unavailable',after);
  const mid=await b.wait(m=>m.type==='state'&&m.players.some(p=>p.id===0&&p.jump?.serial===serial&&p.jump.elapsedMs>=400&&p.jump.elapsedMs<=600));
  const m=mid.players.find(p=>p.id===0),canonical=jumpPoint({x:-2.6,y:jumpGround(-2.6,21.5),z:21.5},0,4,m.jump.elapsedMs);
  approx(m.x,canonical.x);approx(m.y,canonical.y);approx(m.z,canonical.z);assert(m.y-jumpGround(m.x,m.z)>1.9);assert(m.blocked);
  assert.equal(mid.players.find(p=>p.id===1).x,-12.5);
  assert.deepEqual((await a.wait(v=>v.type==='state'&&v.revision===mid.revision)).players,mid.players);
  after=a.messages.length;a.send({type:'attack',seq:++a.actions,target:0,...pick(m)});await a.wait(v=>v.type==='error',after);assert.equal(a.latest().enemy.hp,6);
  const completed=await b.wait(v=>v.type==='state'&&v.players.some(p=>p.id===0&&p.jump?.serial===serial&&p.jump.done));
  const end=completed.players.find(p=>p.id===0);approx(end.z,21.5+4*JUMP_MS/1000);approx(end.y,jumpGround(end.x,end.z));assert(!end.blocked);
  a.pose(pick(end),{jumpAck:serial+1});await delay(170);assert(a.own().jump?.done);
  a.pose(a.pos,{jumpAck:serial});await delay(170);assert(a.own().jump?.done);
  a.pos=pick(end);a.pace=0;a.ack=serial;a.pose(a.pos,{jumpAck:serial});
  await b.wait(v=>v.type==='state'&&v.revision>completed.revision&&v.players.some(p=>p.id===0&&p.jump===null));
  // Yuki crosses the other seam westward. Disconnect cancels the air lock.
  b.face=-Math.PI/2;b.pace=4;b.pose();await delay(145);b.jump();
  const second=await a.wait(v=>v.type==='state'&&v.players.some(p=>p.id===1&&p.jump&&!p.jump.done));
  const serial2=second.players.find(p=>p.id===1).jump.serial;
  const peak=await a.wait(v=>v.type==='state'&&v.players.some(p=>p.id===1&&p.jump?.serial===serial2&&p.jump.elapsedMs>=400&&p.jump.elapsedMs<700));
  const y=peak.players.find(p=>p.id===1);const want=jumpPoint({x:-12.5,y:jumpGround(-12.5,29.5),z:29.5},-Math.PI/2,4,y.jump.elapsedMs);approx(y.x,want.x);approx(y.z,want.z);approx(y.y,want.y);assert(y.x<-13.5);
  const bw=b.token;b.ws.close();
  const gone=await a.wait(v=>v.type==='state'&&v.players.some(p=>p.id===1&&!p.connected));
  const saved=gone.players.find(p=>p.id===1);assert.equal(saved.jump,null);approx(saved.y,jumpGround(saved.x,saved.z));
  const resumed=connect(bw);const w=await resumed.join();assert.deepEqual(pick(w.pose),pick(saved));
  resumed.pos=pick(w.pose);resumed.start();await delay(150);
  resumed.jump();
  const landed=await a.wait(v=>v.type==='state'&&v.players.some(p=>p.id===1&&p.jump?.serial>serial2&&p.jump.done));
  const rp=landed.players.find(p=>p.id===1);resumed.pos=pick(rp);resumed.ack=rp.jump.serial;resumed.pose(resumed.pos,{jumpAck:rp.jump.serial});await resumed.wait(v=>v.type==='state'&&v.revision>landed.revision&&v.players.some(p=>p.id===1&&p.jump===null));assert.equal(resumed.own().jump,null);
  console.log('PASS '+(native?'native packaged':'desktop')+' host-owned jump: moving Lissa crosses training/road seam and Yuki crosses road/meadow seam, exact arcs and shared revisions, forged transform/early+wrong ACK and midair attack denied, canonical landing, independent partner, cancel/reconnect and re-jump');
 }finally{for(const ws of clients)ws.terminate();await h.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
