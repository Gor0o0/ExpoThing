'use strict';
const assert=require('node:assert/strict');
const {once}=require('node:events');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');const {desktopSave,desktopStorage,listCoopSaves}=require('../scripts/coop/save.cjs');
const WS=require('ws');
const {startHost}=require('../scripts/coop/host.cjs');
const {trainingGround,coopRetryPoint,RESCUE_HP}=require('../src/game/coopRoom.ts');
const delay=ms=>new Promise(r=>setTimeout(r,ms));
async function main(){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'coop-retry-')),saveSession=desktopSave({dir,slot:2,mode:'create'}),native=!!process.env.NATIVE_CP,h=native?await require('../evidence/native-transport.cjs').nativeHost({code:'724851',trainingAi:true,saveSession}):startHost({port:0,code:'724851',trainingAi:true,saveSession});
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
  const down=await b.wait(m=>m.type==='state'&&player(m,0)?.hp===0);assert.equal(player(down,1).hp,5);
  let i=a.messages.length;a.action('retry');await a.wait(m=>m.type==='error'&&m.reason==='retry unavailable',i);
  i=b.messages.length;b.action('cast',{target:0,...b.pos});await b.wait(m=>m.type==='castResolved'&&m.enemyHp===4,i);
  const before=listCoopSaves(desktopStorage(dir));assert.equal(before[1].record.progress.foeHp,4);
  b.move(.3,17);const both=await a.wait(m=>m.type==='state'&&m.players.length===2&&m.players.every(p=>p.hp===0)&&m.retry);
  assert.deepEqual(both.retry.ready,[false,false]);assert.equal(both.enemy.hp,4);
  i=b.messages.length;a.action('retry');const vote=await b.wait(m=>m.type==='state'&&m.retry?.ready[0],i);assert.equal(player(vote,0).hp,0);assert.equal(player(vote,1).hp,0);
  i=a.messages.length;b.action('retry');const ev=await a.wait(m=>m.type==='retreated',i);assert.deepEqual(ev,{type:'retreated',actors:[0,1]});
  const resumed=await a.wait(m=>m.type==='state'&&m.players.every(p=>p.hp===RESCUE_HP),i);
  assert.deepEqual((await b.wait(m=>m.type==='state'&&m.revision===resumed.revision)).players,resumed.players);
  for(const [idx,c] of [[0,a],[1,b]]){const p=player(resumed,idx),target=coopRetryPoint(idx);assert.deepEqual({x:p.x,y:p.y,z:p.z},target);await delay(200);assert.deepEqual(c.messages.filter(m=>m.type==='state').at(-1).players.find(p=>p.id===idx).x,target.x);c.pos=target;c.pose();}
  a.pos={...coopRetryPoint(0),x:coopRetryPoint(0).x-.1};await delay(250);assert.equal(b.messages.filter(m=>m.type==='state').at(-1).players.find(p=>p.id===0).x,a.pos.x);
  assert.deepEqual(listCoopSaves(desktopStorage(dir)),before);assert.equal(resumed.enemy.hp,4);
  console.log('PASS '+(native?'packaged native AAR':'desktop')+' real AI both KO, live ally denial, both consent, exact shared retreat positions and HP2, stale old poses ignored, movement resumed, host progress unchanged');
 }finally{for(const ws of clients)ws.terminate();await h.close();fs.rmSync(dir,{recursive:true,force:true});}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
