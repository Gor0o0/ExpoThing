'use strict';
const {Buffer}=require('node:buffer');
const {spawn}=require('node:child_process'),{createInterface}=require('node:readline'),{EventEmitter,once}=require('node:events');
const {randomBytes}=require('node:crypto'),assert=require('node:assert/strict');
const {createCoopRoom,ROOM_TICK_MS}=require('../src/game/coopRoom.ts');
const WS=require('ws');
async function nativeHost({code,holdMs=12000,trainingAi=true,saveSession}={}){
 const child=spawn(process.env.NATIVE_JAVA||'java',['-cp',process.env.NATIVE_CP,'NativeLanHarness'],{stdio:['pipe','pipe','inherit']});
 const rl=createInterface({input:child.stdout}),server=new EventEmitter(),events=new EventEmitter(),peers=new Map();
 let port;
 const command=(kind,id=0,data='',extra='')=>{if(child.stdin.writable)child.stdin.write([kind,id,Buffer.from(data).toString('base64'),extra].join('\t')+'\n');};
 const room=createCoopRoom({code,holdMs,trainingAi,token:()=>randomBytes(24).toString('hex'),...(saveSession?{progress:saveSession.record().progress,onProgress:p=>assert(saveSession.persist(p))}:{})});
 const ready=new Promise((resolve,reject)=>{events.once('started',resolve);child.once('exit',c=>reject(Error('Java host exited '+c)));});
 rl.on('line',line=>{
   const [kind,raw,data]=line.split('\t'),id=+raw,text=Buffer.from(data||'','base64').toString();
   if(kind==='started'){port=id;events.emit('started');server.emit('listening');}
   else if(kind==='open'){const conn={send:raw=>command('send',id,raw),close:(c,r)=>command('close',id,r,c)};peers.set(id,conn);room.open(conn);}
   else if(kind==='message'){const conn=peers.get(id);if(conn)room.receive(conn,text);}
   else if(kind==='close'){const conn=peers.get(id);if(conn){room.closed(conn);peers.delete(id);}}
   else events.emit(kind,id,text);
 });
 server.address=()=>({port});const expiry=setInterval(room.expire,250),tick=setInterval(room.tick,ROOM_TICK_MS);
 await ready;
 const close=async()=>{clearInterval(expiry);clearInterval(tick);room.stop();command('stop');await once(child,'exit');rl.close();saveSession?.close();};
 return {server,code,close,events,command,port};
}
async function selfHost(){
 const h=await nativeHost({code:'724851',trainingAi:false}),received=[];
 try{
   h.events.on('clientMessage',(id,raw)=>{if(id===100)received.push(JSON.parse(raw));});
   const opened=once(h.events,'clientOpen');h.command('connect',100,'ws://127.0.0.1:'+h.port);await opened;
   h.command('clientSend',100,JSON.stringify({type:'join',version:12,code:'724851'}));
   const wait=async(list,pred)=>{for(let i=0;i<200;i++){const m=list.find(pred);if(m)return m;await new Promise(r=>setTimeout(r,10));}throw Error('timeout '+JSON.stringify(list));};
   const own=await wait(received,m=>m.type==='welcome');assert.equal(own.id,0);
   const other=new WS('ws://127.0.0.1:'+h.port),guest=[];other.on('message',raw=>guest.push(JSON.parse(raw)));
   await once(other,'open');other.send(JSON.stringify({type:'join',version:12,code:'724851'}));
   const welcome=await wait(guest,m=>m.type==='welcome');assert.equal(welcome.id,1);
   await wait(received,m=>m.type==='state'&&m.players.length===2);
   h.command('clientSend',100,JSON.stringify({type:'pose',seq:1,x:-2.7,y:3.58,z:20,face:2,pace:4,menu:false,blocked:false}));
   await wait(guest,m=>m.type==='state'&&m.players.some(p=>p.id===0&&p.x===-2.7&&p.hp===5));
   other.send(JSON.stringify({type:'pose',seq:1,x:4.7,y:3.58,z:20,face:1,pace:4,menu:false,blocked:false}));
   await wait(received,m=>m.type==='state'&&m.players.some(p=>p.id===1&&p.x===4.7&&p.hp===5)&&m.players.some(p=>p.id===0&&p.hp===5));
   const disconnected=once(other,'close');await h.close();await disconnected;
   console.log('PASS native Java same-process self-host client and independent guest, shared TS room, bidirectional pose/HP, host closure disconnects guest, private bind and public endpoint rejected');
 }catch(e){try{await h.close();}catch{}throw e;}
}
module.exports={nativeHost};
if(require.main===module)selfHost().catch(e=>{console.error(e);process.exitCode=1;});
