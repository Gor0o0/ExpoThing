'use strict';
const assert=require('node:assert/strict');
const {once}=require('node:events');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');const {desktopSave,desktopStorage,listCoopSaves}=require('../scripts/coop/save.cjs');
const WS=require('ws');
const {startHost}=require('../scripts/coop/host.cjs');
const {trainingGround,WIND_PADS,jumpGround,jumpPoint,JUMP_MS,WIND_LEAP_PACE,JUMP_HEIGHT}=require('../src/game/coopRoom.ts');
const delay=ms=>new Promise(r=>setTimeout(r,ms));
async function main(){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'coop-wind-leap-')),seed=desktopSave({dir,slot:2,mode:'create'});assert(seed.persist({foeHp:0,relayCompleted:true,survey:1}));assert(seed.persist({foeHp:0,relayCompleted:true,survey:2}));seed.close();const saveSession=desktopSave({dir,slot:2,mode:'resume'}),native=!!process.env.NATIVE_CP,h=native?await require('../evidence/native-transport.cjs').nativeHost({code:'724851',trainingAi:false,saveSession}):startHost({port:0,code:'724851',trainingAi:false,saveSession});
 if(!native)await once(h.server,'listening');
 const clients=[],url='ws://127.0.0.1:'+h.server.address().port;
 function connect(){
  const ws=new WS(url),messages=[];clients.push(ws);ws.on('message',raw=>messages.push(JSON.parse(raw.toString())));ws.on('error',()=>{});
  const c={ws,messages,seq:0,seqAction:0,pos:null,timer:null,menu:false,
   wait:async (pred,after=0)=>{for(let i=0;i<1800;i++){const m=messages.slice(after).find(pred);if(m)return m;await delay(10);}throw Error('timeout '+JSON.stringify(messages.slice(-5)));},
   send:m=>{if(ws.readyState===WS.OPEN)ws.send(JSON.stringify(m));},
   pose:()=>{if(c.pos)c.send({type:'pose',seq:++c.seq,...c.pos,face:Math.PI,pace:0,menu:c.menu,blocked:false,...(c.ack?{jumpAck:c.ack}:{})});},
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
  let i=a.messages.length;a.action('windLeap');await a.wait(m=>m.type==='error'&&m.reason==='wind leap unavailable',i);
  a.action('wind',{pad:0});await b.wait(m=>m.type==='state'&&m.wind.pads[0]===0);b.action('wind',{pad:1});await a.wait(m=>m.type==='state'&&m.wind.openMs>0);
  const clients2=[a,b];for(let id=0;id<2;id++){
   const c=clients2[id],other=clients2[1-id],origin=c.pos,prior=player(other.messages.filter(m=>m.type==='state').at(-1),1-id);
   i=other.messages.length;c.action('windLeap');const launched=await other.wait(m=>m.type==='state'&&player(m,id)?.jump?.boosted,i);
   assert(launched.wind.used[id]);const serial=player(launched,id).jump.serial;
   const peak=await other.wait(m=>m.type==='state'&&player(m,id)?.jump?.serial===serial&&player(m,id).jump.elapsedMs>=400&&player(m,id).jump.elapsedMs<=600,i),p=player(peak,id);
   const canonical=jumpPoint(origin,Math.PI,WIND_LEAP_PACE,p.jump.elapsedMs,true);assert(Math.abs(p.y-canonical.y)<1e-8&&Math.abs(p.z-canonical.z)<1e-8&&p.y-jumpGround(p.x,p.z)>JUMP_HEIGHT);
   assert.deepEqual(player(peak,1-id),prior);assert.deepEqual((await c.wait(m=>m.type==='state'&&m.revision===peak.revision)).players,peak.players);
   const landed=await other.wait(m=>m.type==='state'&&player(m,id)?.jump?.serial===serial&&player(m,id).jump.done,i),end=player(landed,id);
   const target=jumpPoint(origin,Math.PI,WIND_LEAP_PACE,JUMP_MS,true);assert(Math.abs(end.z-target.z)<1e-8&&Math.abs(end.y-target.y)<1e-8);
   c.pos={x:end.x,y:end.y,z:end.z};c.ack=serial;c.pose();await other.wait(m=>m.type==='state'&&m.revision>landed.revision&&player(m,id).jump===null,i);
   c.move(WIND_PADS[id].x,WIND_PADS[id].z);await delay(180);i=c.messages.length;c.action('windLeap');await c.wait(m=>m.type==='error'&&m.reason==='wind leap unavailable',i);
  }
  assert.deepEqual(disk(),bytes);assert.deepEqual(listCoopSaves(desktopStorage(dir)),before);
  console.log('PASS '+(native?'packaged native AAR':'desktop')+' two actual relay owners one boost each, exact host arc/peak/ACK and unchanged other, used denial and exact V2 bytes');
 }finally{for(const ws of clients)ws.terminate();await h.close();fs.rmSync(dir,{recursive:true,force:true});}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
