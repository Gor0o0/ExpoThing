'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {once}=require('node:events'),WS=require('ws');
const {startHost}=require('../scripts/coop/host.cjs'),{desktopSave,desktopStorage,listCoopSaves}=require('../scripts/coop/save.cjs');
const {trainingGround,COOP_REST_SITES,coopRestGround}=require('../src/game/coopRoom.ts');
const delay=ms=>new Promise(r=>setTimeout(r,ms));
async function main(){
 const native=!!process.env.NATIVE_CP,dir=fs.mkdtempSync(path.join(os.tmpdir(),'coop-rest-')),clients=[];
 const storage=desktopStorage(dir),info=()=>listCoopSaves(storage),saveSession=desktopSave({dir,slot:2,mode:'create'});
 const h=native?await require('../evidence/native-transport.cjs').nativeHost({code:'724851',trainingAi:true,saveSession}):startHost({port:0,code:'724851',trainingAi:true,saveSession});
 if(!native)await once(h.server,'listening');
 const url='ws://127.0.0.1:'+h.server.address().port;
 function connect(){
  const ws=new WS(url),messages=[];clients.push(ws);ws.on('message',raw=>messages.push(JSON.parse(raw.toString())));ws.on('error',()=>{});
  const c={ws,messages,seq:0,seqAction:0,pos:null,timer:null,
   wait:async (pred,after=0)=>{for(let i=0;i<1800;i++){const m=messages.slice(after).find(pred);if(m)return m;await delay(10);}throw Error('timeout '+JSON.stringify(messages.slice(-5)));},
   send:m=>{if(ws.readyState===WS.OPEN)ws.send(JSON.stringify(m));},
   pose:()=>{if(c.pos)c.send({type:'pose',seq:++c.seq,...c.pos,face:Math.PI,pace:0,menu:false,blocked:false});},
   move:(x,z,y=trainingGround(x,z))=>{c.pos={x,y,z};c.pose();},
   action:(type,extra={})=>c.send({type,seq:++c.seqAction,...extra}),
   join:async()=>{if(ws.readyState!==WS.OPEN)await once(ws,'open');c.send({type:'join',version:12,code:'724851'});const w=await c.wait(m=>m.type==='welcome');c.id=w.id;return w;},
   start:()=>{c.timer=setInterval(c.pose,100);ws.once('close',()=>clearInterval(c.timer));}
  };return c;
 }
 const player=(m,id)=>m.players.find(p=>p.id===id);
 const err=async(c,reason,send)=>{const i=c.messages.length;send();await c.wait(m=>m.type==='error'&&m.reason===reason,i);};
 try{
  const a=connect(),b=connect();await a.join();await b.join();a.move(-.3,17);b.move(.3,17);a.start();b.start();
  const hit=await b.wait(m=>m.type==='enemyStrike'&&m.victims.length===2);assert(hit.victims.every(v=>v.hp===4));
  const where=i=>{const s=COOP_REST_SITES[i];return [s.x,s.z,coopRestGround(i,s.x,s.z)];};
  a.move(...where(0));b.move(0,25);await delay(150);
  await err(a,'rest unavailable',()=>a.action('rest'));
  for(const [kind,hp] of [['cast',4],['castAlt',2],['castField',0]]){
   const i=b.messages.length;b.action(kind,{target:0,...b.pos});
   const resolved=await b.wait(m=>m.type==='castResolved'&&m.enemyHp===hp,i);
   await b.wait(m=>m.type==='state'&&player(m,1).basicCooldown===0&&!player(m,1).casting,b.messages.indexOf(resolved)+1);
  }
  const unchanged=info();assert.equal(unchanged[1].record.progress.foeHp,0);
  b.move(...where(1));await delay(2300);
  await err(a,'invalid rest intent',()=>a.action('rest',{actor:1,hp:5,site:1}));
  a.move(1.2,25.1,10);await delay(150);await err(a,'rest unavailable',()=>a.action('rest'));
  a.move(...where(0));await delay(150);
  let i=b.messages.length;a.action('rest');
  const ev=await b.wait(m=>m.type==='rested'&&m.actor===0,i);
  assert.deepEqual(ev,{type:'rested',actor:0,site:0,hp:5});
  const healed=await b.wait(m=>m.type==='state'&&player(m,0).hp===5,i);
  assert.equal(player(healed,1).hp,4);assert.deepEqual((await a.wait(m=>m.type==='state'&&m.revision===healed.revision)).players,healed.players);
  assert.deepEqual((await a.wait(m=>m.type==='rested')),ev);
  i=a.messages.length;b.action('rest');
  const second=await a.wait(m=>m.type==='rested'&&m.actor===1,i);assert.equal(second.site,1);
  const both=await a.wait(m=>m.type==='state'&&m.players.every(p=>p.hp===5),i);
  assert.deepEqual((await b.wait(m=>m.type==='state'&&m.revision===both.revision)).players,both.players);
  await err(a,'rest unavailable',()=>a.action('rest'));assert.deepEqual(info(),unchanged);
  console.log('PASS '+(native?'packaged native AAR':'desktop')+' actual two-player AI damage, legitimate enemy defeated, forged/height/foe/full denied, actual tea/shelter owner-only HP5, shared exact event/revisions, V1 host unchanged');
 }finally{for(const ws of clients)ws.terminate();await h.close();fs.rmSync(dir,{recursive:true,force:true});}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
