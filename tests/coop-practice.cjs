'use strict';
const assert=require('node:assert/strict');
const {once}=require('node:events');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');const {desktopSave,desktopStorage,listCoopSaves}=require('../scripts/coop/save.cjs');
const WS=require('ws');
const {startHost}=require('../scripts/coop/host.cjs');
const {trainingGround,WIND_PADS}=require('../src/game/coopRoom.ts');
const delay=ms=>new Promise(r=>setTimeout(r,ms));
async function main(){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'coop-practice-')),seed=desktopSave({dir,slot:2,mode:'create'});assert(seed.persist({foeHp:0,relayCompleted:true,survey:1}));assert(seed.persist({foeHp:0,relayCompleted:true,survey:2}));seed.close();const saveSession=desktopSave({dir,slot:2,mode:'resume'}),native=!!process.env.NATIVE_CP,h=native?await require('../evidence/native-transport.cjs').nativeHost({code:'724851',trainingAi:false,saveSession}):startHost({port:0,code:'724851',trainingAi:false,saveSession});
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
  const disk=()=>Object.fromEntries(fs.readdirSync(dir).filter(n=>n.endsWith('.json')).map(n=>[n,fs.readFileSync(path.join(dir,n),'utf8')]));
  const before=listCoopSaves(desktopStorage(dir)),bytes=disk();const a=connect(),b=connect();await a.join();await b.join();a.move(WIND_PADS[0].x,WIND_PADS[0].z);b.move(WIND_PADS[1].x,WIND_PADS[1].z);a.start();b.start();await delay(200);
  let i=b.messages.length;a.action('practice');const vote=await b.wait(m=>m.type==='state'&&m.practice?.ready[0],i);assert.equal(vote.enemy.hp,0);assert.equal(vote.survey.stage,2);
  i=a.messages.length;b.action('practice');const active=await a.wait(m=>m.type==='state'&&m.practice?.active,i);assert.equal(active.enemy.hp,6);assert.equal(active.survey,undefined);assert.deepEqual((await b.wait(m=>m.type==='state'&&m.revision===active.revision)).practice,active.practice);assert.deepEqual(disk(),bytes);
  for(const [kind,hp] of [['cast',4],['castAlt',2],['castField',0]]){i=a.messages.length;b.action(kind,{target:0,...b.pos});await a.wait(m=>m.type==='castResolved'&&m.enemyHp===hp,i);await b.wait(m=>m.type==='state'&&player(m,1).basicCooldown===0&&!player(m,1).casting,i);}
  const done=await a.wait(m=>m.type==='state'&&m.enemy.hp===0&&m.practice&&!m.practice.active&&m.survey?.stage===2,i);
  assert.deepEqual((await b.wait(m=>m.type==='state'&&m.revision===done.revision)).survey,done.survey);assert.deepEqual(disk(),bytes);assert.deepEqual(listCoopSaves(desktopStorage(dir)),before);
  await delay(2400);i=b.messages.length;a.action('practice');await b.wait(m=>m.type==='state'&&m.practice?.ready[0],i);b.action('practice');await a.wait(m=>m.type==='state'&&m.practice?.active&&m.revision>done.revision);i=b.messages.length;a.action('practice');const stopped=await b.wait(m=>m.type==='state'&&m.practice&&!m.practice.active&&m.enemy.hp===0&&m.revision>done.revision,i);assert.equal(stopped.survey.stage,2);assert.deepEqual(disk(),bytes);assert.deepEqual(listCoopSaves(desktopStorage(dir)),before);
  console.log('PASS '+(native?'packaged native AAR':'desktop')+' independent votes, real cast defeat, existing V2 survey restored, repeat practice/stop, exact host generation bytes unchanged');
 }finally{for(const ws of clients)ws.terminate();await h.close();fs.rmSync(dir,{recursive:true,force:true});}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
