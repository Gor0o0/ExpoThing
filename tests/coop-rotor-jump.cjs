'use strict';
const assert=require('node:assert/strict');
const {once}=require('node:events');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');const {desktopSave,desktopStorage,listCoopSaves}=require('../scripts/coop/save.cjs');
const WS=require('ws');
const {startHost}=require('../scripts/coop/host.cjs');
const {jumpGround,jumpPoint,JUMP_MS}=require('../src/game/coopRoom.ts');
const delay=ms=>new Promise(r=>setTimeout(r,ms));
async function main(){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'coop-rotor-jump-')),seed=desktopSave({dir,slot:2,mode:'create'});assert(seed.persist({foeHp:0,relayCompleted:true,survey:1}));assert(seed.persist({foeHp:0,relayCompleted:true,survey:2}));seed.close();const saveSession=desktopSave({dir,slot:2,mode:'resume'}),native=!!process.env.NATIVE_CP,h=native?await require('../evidence/native-transport.cjs').nativeHost({code:'724851',trainingAi:false,saveSession}):startHost({port:0,code:'724851',trainingAi:false,saveSession});
 if(!native)await once(h.server,'listening');
 const clients=[],url='ws://127.0.0.1:'+h.server.address().port;
 function connect(){
  const ws=new WS(url),messages=[];clients.push(ws);ws.on('message',raw=>messages.push(JSON.parse(raw.toString())));ws.on('error',()=>{});
  const c={ws,messages,seq:0,seqAction:0,pos:null,timer:null,menu:false,
   wait:async (pred,after=0)=>{for(let i=0;i<1800;i++){const m=messages.slice(after).find(pred);if(m)return m;await delay(10);}throw Error('timeout '+JSON.stringify(messages.slice(-5)));},
   send:m=>{if(ws.readyState===WS.OPEN)ws.send(JSON.stringify(m));},
   pose:()=>{if(c.pos)c.send({type:'pose',seq:++c.seq,...c.pos,face:c.face??0,pace:c.pace??0,menu:c.menu,blocked:false,...(c.ack?{jumpAck:c.ack}:{})});},
   move:(x,z,y=jumpGround(x,z))=>{c.pos={x,y,z};c.pose();},
   action:(type,extra={})=>c.send({type,seq:++c.seqAction,...extra}),
   join:async()=>{if(ws.readyState!==WS.OPEN)await once(ws,'open');c.send({type:'join',version:12,code:'724851'});const w=await c.wait(m=>m.type==='welcome');c.id=w.id;return w;},
   start:()=>{c.timer=setInterval(c.pose,100);ws.once('close',()=>clearInterval(c.timer));}
  };return c;
 }
 const player=(m,id)=>m.players.find(p=>p.id===id);
 try{
  const disk=()=>Object.fromEntries(fs.readdirSync(dir).filter(n=>n.endsWith('.json')).map(n=>[n,fs.readFileSync(path.join(dir,n),'utf8')]));
  const before=listCoopSaves(desktopStorage(dir)),bytes=disk();const a=connect(),b=connect();await a.join();await b.join();a.face=Math.PI/2;a.pace=4;a.move(18.5,-2);b.face=-Math.PI/2;b.pace=4;b.move(23.5,-2.1);a.start();b.start();await delay(200);
  let i=a.messages.length;a.action('jumpStart',{x:21,z:-5});await a.wait(m=>m.type==='error'&&m.reason==='invalid jump intent',i);
  const clients2=[a,b];for(let id=0;id<2;id++){
   const c=clients2[id],other=clients2[1-id],origin=c.pos,prior=player(other.messages.filter(m=>m.type==='state').at(-1),1-id);
   i=other.messages.length;c.action('jumpStart');const launched=await other.wait(m=>m.type==='state'&&player(m,id)?.jump&&!player(m,id).jump.done,i);
   assert(!player(launched,id).jump.boosted);const serial=player(launched,id).jump.serial;
   c.pos={x:50,y:30,z:50};c.ack=serial;c.pose(); // premature ACK/forged coordinate cannot steer
   const peak=await other.wait(m=>m.type==='state'&&player(m,id)?.jump?.serial===serial&&player(m,id).jump.elapsedMs>=400&&player(m,id).jump.elapsedMs<=600,i),p=player(peak,id);
   const canonical=jumpPoint(origin,c.face,4,p.jump.elapsedMs);assert(Math.abs(p.y-canonical.y)<1e-8&&Math.abs(p.z-canonical.z)<1e-8&&Math.abs(p.x-canonical.x)<1e-8&&p.y-jumpGround(p.x,p.z)>1.9);
   assert.deepEqual(player(peak,1-id),prior);assert.deepEqual((await c.wait(m=>m.type==='state'&&m.revision===peak.revision)).players,peak.players);
   const landed=await other.wait(m=>m.type==='state'&&player(m,id)?.jump?.serial===serial&&player(m,id).jump.done,i),end=player(landed,id);
   const target=jumpPoint(origin,c.face,4,JUMP_MS);assert(Math.abs(end.z-target.z)<1e-8&&Math.abs(end.y-target.y)<1e-8&&Math.abs(end.x-target.x)<1e-8);
   assert(Math.abs(end.x-(id===0?22.22:19.78))<1e-8);
   c.ack=serial+1;c.pose();await delay(150);assert(player(c.messages.filter(m=>m.type==='state').at(-1),id).jump.done);
   c.pos={x:end.x,y:end.y,z:end.z};c.pace=0;c.ack=serial;c.pose();await other.wait(m=>m.type==='state'&&m.revision>landed.revision&&player(m,id).jump===null,i);
  }
  // A northward jump clips before the blade envelope.
  a.face=Math.PI;a.pace=4;a.move(18.5,-2.8);await delay(180);i=b.messages.length;a.action('jumpStart');
  const clip=await b.wait(m=>m.type==='state'&&player(m,0)?.jump?.done,i),end=player(clip,0);assert.equal(end.z,-3.45);
  a.pos={x:end.x,y:end.y,z:end.z};a.ack=end.jump.serial;a.pace=0;a.pose();await b.wait(m=>m.type==='state'&&m.revision>clip.revision&&player(m,0).jump===null,i);
  // Still supports a genuine owner action after landing, independently.
  i=b.messages.length;a.action('rotor',{index:0});
  await b.wait(m=>m.type==='state'&&m.rotors?.[0]?.actor===0,i);
  b.move(23.5,-3.35);await delay(180);i=a.messages.length;b.action('rotor',{index:1});
  await a.wait(m=>m.type==='state'&&m.rotors?.[1]?.actor===1,i);
  a.move(18.5,-4,5.3);await delay(180);i=a.messages.length;a.action('jumpStart');await a.wait(m=>m.type==='error'&&m.reason==='jump unavailable',i);
  a.move(18.5,-2);await delay(180);i=a.messages.length;a.action('windLeap');await a.wait(m=>m.type==='error'&&m.reason==='wind leap unavailable',i);
  assert.deepEqual(disk(),bytes);assert.deepEqual(listCoopSaves(desktopStorage(dir)),before);
  console.log('PASS '+(native?'packaged native AAR':'desktop')+' two ordinary courtyard jumps, blade-side clipping, exact host arc/peak/ACK, forged pose denied, independent rotor activation after landing, unchanged partner and exact V2 bytes');
 }finally{for(const ws of clients)ws.terminate();await h.close();fs.rmSync(dir,{recursive:true,force:true});}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
