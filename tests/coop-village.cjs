'use strict';
const assert=require('node:assert/strict');
const {once}=require('node:events');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');const {desktopSave,desktopStorage,listCoopSaves}=require('../scripts/coop/save.cjs');
const WS=require('ws');
const {startHost}=require('../scripts/coop/host.cjs');
const {trainingGround,WIND_PADS,coopVillageArrival,jumpGround}=require('../src/game/coopRoom.ts');
const delay=ms=>new Promise(r=>setTimeout(r,ms));
async function main(){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'coop-village-')),seed=desktopSave({dir,slot:2,mode:'create'});assert(seed.persist({foeHp:0,relayCompleted:true,survey:1}));assert(seed.persist({foeHp:0,relayCompleted:true,survey:2}));seed.close();const saveSession=desktopSave({dir,slot:2,mode:'resume'}),native=!!process.env.NATIVE_CP,h=native?await require('../evidence/native-transport.cjs').nativeHost({code:'724851',trainingAi:false,saveSession}):startHost({port:0,code:'724851',trainingAi:false,saveSession});
 if(!native)await once(h.server,'listening');
 const clients=[],url='ws://127.0.0.1:'+h.server.address().port;
 function connect(){
  const ws=new WS(url),messages=[];clients.push(ws);ws.on('message',raw=>messages.push(JSON.parse(raw.toString())));ws.on('error',()=>{});
  const c={ws,messages,seq:0,seqAction:0,pos:null,timer:null,menu:false,
   wait:async (pred,after=0)=>{for(let i=0;i<1800;i++){const m=messages.slice(after).find(pred);if(m)return m;await delay(10);}throw Error('timeout '+JSON.stringify(messages.slice(-5)));},
   send:m=>{if(ws.readyState===WS.OPEN)ws.send(JSON.stringify(m));},
   pose:()=>{if(c.pos)c.send({type:'pose',seq:++c.seq,...c.pos,face:Math.PI,pace:0,menu:c.menu,blocked:false});},
   move:(x,z,y=trainingGround(x,z))=>{c.pos={x,y,z};c.pose();},
   action:(type,extra={})=>c.send({type,seq:++c.seqAction,...extra}),
   join:async()=>{if(ws.readyState!==WS.OPEN)await once(ws,'open');c.send({type:'join',version:12,code:'724851'});const w=await c.wait(m=>m.type==='welcome');c.id=w.id;return w;},
   start:()=>{c.timer=setInterval(c.pose,100);ws.once('close',()=>clearInterval(c.timer));}
  };return c;
 }
 const player=(m,id)=>m.players.find(p=>p.id===id);
 try{
  const disk=()=>Object.fromEntries(fs.readdirSync(dir).filter(n=>n.endsWith('.json')).map(n=>[n,fs.readFileSync(path.join(dir,n),'utf8')]));
  const before=listCoopSaves(desktopStorage(dir)),bytes=disk();const a=connect(),b=connect();await a.join();await b.join();a.move(WIND_PADS[0].x,WIND_PADS[0].z);b.move(WIND_PADS[1].x,WIND_PADS[1].z);a.start();b.start();await delay(200);
  let i=b.messages.length;a.action('practice');await b.wait(m=>m.type==='state'&&m.practice?.ready[0],i);b.action('practice');await a.wait(m=>m.type==='state'&&m.practice?.active);
  a.move(-15,29,jumpGround(-15,29));await delay(150);a.menu=true;a.pose();await b.wait(m=>m.type==='state'&&player(m,0)?.menu);i=a.messages.length;a.action('returnVillage');await a.wait(m=>m.type==='error'&&m.reason==='village return unavailable',i);b.action('practice');await a.wait(m=>m.type==='state'&&m.practice&&!m.practice.active&&m.enemy.hp===0,i);
  // Reopen menu after practice and set the raw partner on preferred arrival.
  const preferred=coopVillageArrival(0,null);b.move(preferred.x,preferred.z,preferred.y);await delay(150);
  const m0=b.messages.length;a.menu=true;a.pose();const menu=await b.wait(m=>m.type==='state'&&player(m,0)?.menu,m0);const partner=player(menu,1),dest=coopVillageArrival(0,partner);assert(dest&&Math.hypot(dest.x-partner.x,dest.z-partner.z)>=.75);
  i=b.messages.length;a.action('returnVillage');const ev=await b.wait(m=>m.type==='returnedToVillage',i);assert.deepEqual(ev,{type:'returnedToVillage',actor:0});
  const returned=await b.wait(m=>m.type==='state'&&player(m,0)?.x===dest.x&&player(m,0)?.z===dest.z,i);assert.equal(player(returned,0).hp,5);assert.equal(player(returned,0).hero,0);assert.equal(player(returned,0).menu,false);assert.deepEqual(player(returned,1),partner);assert.deepEqual((await a.wait(m=>m.type==='state'&&m.revision===returned.revision)).players,returned.players);
  // Browser-like old heartbeats still target old position; host fences them.
  await delay(350);assert.equal(b.messages.filter(m=>m.type==='state').at(-1).players[0].x,dest.x);a.menu=false;a.pos=dest;a.pose();await delay(150);
  a.pos={...dest,x:dest.x+.1};a.pose();await b.wait(m=>m.type==='state'&&player(m,0)?.x===a.pos.x,i);assert.deepEqual(disk(),bytes);assert.deepEqual(listCoopSaves(desktopStorage(dir)),before);
  console.log('PASS '+(native?'packaged native AAR':'desktop')+' practice return denied, actual two-client own village return, alternate clear arrival, exact HP/partner and save bytes, stale pose fence, movement resumes');
 }finally{for(const ws of clients)ws.terminate();await h.close();fs.rmSync(dir,{recursive:true,force:true});}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
