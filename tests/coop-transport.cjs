'use strict';
const assert=require('node:assert/strict');
const {once}=require('node:events');
const WebSocket=require('ws');
const {startHost}=require('../scripts/coop/host.cjs');
const delay=ms=>new Promise(r=>setTimeout(r,ms));
async function main(){
 const h=process.env.NATIVE_CP?await require('../evidence/native-transport.cjs').nativeHost({code:'724851',holdMs:800,trainingAi:false}):startHost({port:0,code:'724851',holdMs:800,trainingAi:false});if(!process.env.NATIVE_CP)await once(h.server,'listening');
 const url='ws://127.0.0.1:'+h.server.address().port,clients=[];
 function connect(code='724851',token){
  const ws=new WebSocket(url),msgs=[];clients.push(ws);
  ws.on('message',raw=>msgs.push(JSON.parse(raw.toString())));
  ws.on('error',()=>{});
  return {ws,msgs,send:m=>ws.send(JSON.stringify(m)),join:async()=>{if(ws.readyState!==WebSocket.OPEN)await once(ws,'open');ws.send(JSON.stringify({type:'join',version:12,code,...(token?{token}:{})}));},wait:async fn=>{for(let i=0;i<200;i++){const m=msgs.find(fn);if(m)return m;await delay(5);}throw Error('timeout '+JSON.stringify(msgs));}};
 }
 try{
  const a=connect(),b=connect();await a.join();const aw=await a.wait(m=>m.type==='welcome');await b.join();const bw=await b.wait(m=>m.type==='welcome');
  assert.equal(aw.id,0);assert.equal(bw.id,1);assert.notEqual(aw.token,bw.token);assert.equal(aw.hero,0);assert.equal(bw.hero,1);
  await a.wait(m=>m.type==='state'&&m.players.length===2);await b.wait(m=>m.type==='state'&&m.players.length===2);
  const c=connect();await c.join();await c.wait(m=>m.type==='error'&&m.reason==='room full');
  const bad=connect('000000');await bad.join();await bad.wait(m=>m.type==='error'&&m.reason==='room code or protocol');
  const pose=(seq,x,extra={})=>({type:'pose',seq,x,y:3.58,z:20,face:2,pace:4,menu:false,blocked:false,...extra});
  a.send(pose(1,2.4));await b.wait(m=>m.type==='state'&&m.players.some(p=>p.id===0&&p.x===2.4&&p.face===2&&p.hp===5));
  a.send(pose(2,8,{id:1}));await a.wait(m=>m.type==='error'&&m.reason==='invalid pose');
  const old=a.msgs.length;a.send(pose(2,8,{hp:1}));await a.wait(m=>m.type==='error'&&m.reason==='invalid pose'&&a.msgs.indexOf(m)>=old);
  await delay(35);b.send(pose(1,-2));await a.wait(m=>m.type==='state'&&m.players.some(p=>p.id===1&&p.x===-2)&&m.players.some(p=>p.id===0&&p.x===2.4));
  a.send({type:'select',hero:1});await a.wait(m=>m.type==='error'&&m.reason==='select only own hero in safe menu');
  a.send(pose(2,2.4,{menu:true,pace:0,blocked:true}));await b.wait(m=>m.type==='state'&&m.players.some(p=>p.id===0&&p.menu&&p.blocked));
  a.send({type:'select',hero:1});await delay(35);assert(!a.msgs.some(m=>m.type==='selected'));
  a.send(pose(3,2.4,{menu:true,pace:0,blocked:false}));await b.wait(m=>m.type==='state'&&m.players.some(p=>p.id===0&&p.menu&&!p.blocked));
  a.send({type:'select',hero:1,id:1});await delay(35);assert(!a.msgs.some(m=>m.type==='selected'));
  a.send({type:'select',hero:1});await a.wait(m=>m.type==='selected'&&m.hero===1);await b.wait(m=>m.type==='state'&&m.players.some(p=>p.id===0&&p.hero===1)&&m.players.some(p=>p.id===1&&p.hero===1));
  a.ws.close();await b.wait(m=>m.type==='state'&&m.players.some(p=>p.id===0&&!p.connected));
  const resumed=connect('724851',aw.token);await resumed.join();const rw=await resumed.wait(m=>m.type==='welcome');assert.equal(rw.id,0);assert.equal(rw.hero,1);assert.equal(rw.pose.x,2.4);assert.equal(rw.pose.hp,5);
  const duplicate=connect('724851',aw.token);await duplicate.join();await duplicate.wait(m=>m.type==='error'&&m.reason==='already connected');
  resumed.send({type:'leave'});await b.wait(m=>m.type==='state'&&m.players.length===1&&m.players[0].id===1);
  const replacement=connect();await replacement.join();const nw=await replacement.wait(m=>m.type==='welcome');assert.equal(nw.id,0);assert.notEqual(nw.token,aw.token);assert.equal(nw.hero,0);
  replacement.ws.close();await delay(1000);const expired=connect('724851',nw.token);await expired.join();await expired.wait(m=>m.type==='error'&&m.reason==='expired token');
  console.log('PASS actual WebSocket server: two separate owners, third refused, wrong code refused, independent pose/HP, spoof rejected, menu-only own hero selection, reconnect retained state, duplicate rejected, leave releases slot, expired token refused');
 }finally{for(const ws of clients)ws.terminate();await h.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
