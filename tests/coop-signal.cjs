'use strict';
const assert=require('node:assert/strict');
const {once}=require('node:events');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');const {desktopSave,desktopStorage,listCoopSaves}=require('../scripts/coop/save.cjs');
const WS=require('ws');
const {startHost}=require('../scripts/coop/host.cjs');
const {trainingGround,WIND_PADS,COOP_SIGNAL_COOLDOWN_MS}=require('../src/game/coopRoom.ts');
const delay=ms=>new Promise(r=>setTimeout(r,ms));
async function main(){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'coop-signal-')),seed=desktopSave({dir,slot:2,mode:'create'});assert(seed.persist({foeHp:0,relayCompleted:true,survey:1}));assert(seed.persist({foeHp:0,relayCompleted:true,survey:2}));seed.close();const saveSession=desktopSave({dir,slot:2,mode:'resume'}),native=!!process.env.NATIVE_CP,h=native?await require('../evidence/native-transport.cjs').nativeHost({code:'724851',trainingAi:false,saveSession}):startHost({port:0,code:'724851',trainingAi:false,saveSession});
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
  const last=c=>c.messages.filter(m=>m.type==='state').at(-1);
  const old=last(b),start=b.messages.length;
  a.action('signal',{signal:0});const e=await b.wait(m=>m.type==='partnerSignal',start);assert.deepEqual(e,{type:'partnerSignal',actor:0,signal:0});assert.deepEqual(await a.wait(m=>m.type==='partnerSignal'),e);
  let i=a.messages.length;a.action('signal',{signal:1});await a.wait(m=>m.type==='error'&&m.reason==='signal cooling down',i);assert.equal(b.messages.slice(start).filter(m=>m.type==='partnerSignal').length,1);
  i=b.messages.length;b.action('signal',{signal:2,actor:0});await b.wait(m=>m.type==='error'&&m.reason==='invalid signal intent',i);
  i=a.messages.length;b.action('signal',{signal:2});assert.deepEqual(await a.wait(m=>m.type==='partnerSignal',i),{type:'partnerSignal',actor:1,signal:2});
  await delay(COOP_SIGNAL_COOLDOWN_MS);i=b.messages.length;a.action('signal',{signal:3});assert.deepEqual(await b.wait(m=>m.type==='partnerSignal',i),{type:'partnerSignal',actor:0,signal:3});
  const cur=last(b);for(const id of [0,1])assert.deepEqual(player(cur,id),player(old,id));assert.deepEqual(cur.enemy,old.enemy);assert.deepEqual(cur.survey,old.survey);assert.deepEqual(cur.wind,old.wind);assert.deepEqual(disk(),bytes);assert.deepEqual(listCoopSaves(desktopStorage(dir)),before);
  b.send({type:'leave'});await a.wait(m=>m.type==='state'&&m.players.length===1);i=a.messages.length;a.action('signal',{signal:1});await a.wait(m=>m.type==='error'&&m.reason==='signal unavailable',i);assert.deepEqual(disk(),bytes);
  console.log('PASS '+(native?'packaged native AAR':'desktop')+' two independent actual clients fixed signals both directions, forged sender and spam denial, leave denial and exact V2 bytes');
 }finally{for(const ws of clients)ws.terminate();await h.close();fs.rmSync(dir,{recursive:true,force:true});}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
