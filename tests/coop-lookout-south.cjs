'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {once}=require('node:events'),WS=require('ws');
const {startHost}=require('../scripts/coop/host.cjs'),{desktopSave,desktopStorage,listCoopSaves}=require('../scripts/coop/save.cjs');
const {COOP_PROTOCOL,COOP_LOOKOUT,COOP_SOUTH_LOOKOUT}=require('../src/game/coopRoom.ts');
const delay=ms=>new Promise(r=>setTimeout(r,ms));
async function main(){
 const native=!!process.env.NATIVE_CP,dir=fs.mkdtempSync(path.join(os.tmpdir(),'coop-lookout-south-')),clients=[];let h;
 const storage=desktopStorage(dir);const info=()=>listCoopSaves(storage);
 async function host(slot,mode){
  const saveSession=desktopSave({dir,slot,mode});
  h=native?await require('../evidence/native-transport.cjs').nativeHost({code:'724851',trainingAi:false,saveSession}):startHost({port:0,code:'724851',trainingAi:false,saveSession,onSaveError:e=>{throw Error(e);}});
  if(!native)await once(h.server,'listening');return 'ws://127.0.0.1:'+h.server.address().port;
 }
 function client(url,token){
  const ws=new WS(url),messages=[];clients.push(ws);ws.on('message',raw=>messages.push(JSON.parse(raw.toString())));ws.on('error',()=>{});
  const c={ws,messages,seq:0,actions:0,timer:null,pos:null,
   wait:async (pred,after=0)=>{for(let i=0;i<1000;i++){const m=messages.slice(after).find(pred);if(m)return m;await delay(10);}throw Error('timeout '+JSON.stringify(messages.slice(-2)));},
   send:m=>{if(ws.readyState===WS.OPEN)ws.send(JSON.stringify(m));},
   pose:()=>{if(c.pos)c.send({type:'pose',seq:++c.seq,face:Math.PI,pace:0,menu:false,blocked:false,...c.pos});},
   move:(p,extra={})=>{c.pos={x:p.x,y:p.y,z:p.z,...extra};c.pose();},
   start:()=>{c.timer=setInterval(c.pose,100);ws.once('close',()=>clearInterval(c.timer));},
   join:async()=>{if(ws.readyState!==WS.OPEN)await once(ws,'open');c.send({type:'join',version:COOP_PROTOCOL,code:'724851',...(token?{token}:{})});const w=await c.wait(m=>m.type==='welcome');c.id=w.id;c.token=w.token;return w;},
   mark:(extra={})=>c.send({type:'lookoutSouthMark',seq:++c.actions,...extra}),
   north:()=>c.send({type:'lookoutMark',seq:++c.actions}),
   state:()=>messages.filter(m=>m.type==='state').at(-1)
  };return c;
 }
 async function pair(url){const a=client(url),b=client(url);await a.join();await b.join();a.start();b.start();await delay(150);return [a,b];}
 async function close(){for(const ws of clients.splice(0))ws.terminate();await h.close();h=null;}
 const err=async(c,reason,send)=>{const after=c.messages.length;send();await c.wait(m=>m.type==='error'&&m.reason===reason,after);};
 const state=(c,pred,after=0)=>c.wait(m=>m.type==='state'&&pred(m.lookoutSouth,m),after);
 const disk=()=>Object.fromEntries(fs.readdirSync(dir).filter(n=>n.endsWith('.json')).map(n=>[n,fs.readFileSync(path.join(dir,n)).toString('hex')]));
 const post=COOP_SOUTH_LOOKOUT;
 try{
  let checkpoint=desktopSave({dir,slot:1,mode:'create'});assert(checkpoint.persist({foeHp:0,relayCompleted:true,survey:1}));checkpoint.close();
  let url=await host(1,'resume'),[a,b]=await pair(url);a.move(post);b.move(post);await delay(150);assert.equal(a.state().lookoutSouth,undefined);await err(a,'lookout unavailable',()=>a.mark());await close();
  checkpoint=desktopSave({dir,slot:2,mode:'create'});assert(checkpoint.persist({foeHp:0,relayCompleted:true,survey:1}));assert(checkpoint.persist({foeHp:0,relayCompleted:true,survey:2}));checkpoint.close();
  const bytes=disk(),saved=info();url=await host(2,'resume');[a,b]=await pair(url);assert.deepEqual(a.state().lookout,{visited:false,ready:[false,false]});assert.equal(a.state().lookoutSouth,undefined);
  a.move(post);b.move(post);await delay(150);await err(a,'lookout unavailable',()=>a.mark());
  a.move(COOP_LOOKOUT);b.move(COOP_LOOKOUT);await delay(150);a.north();b.north();
  await state(a,l=>!!l&&!l.visited);assert.deepEqual(a.state().lookout,{visited:true,ready:[false,false]});
  await err(a,'lookout unavailable',()=>a.mark());a.move(post);b.move({...post,x:post.x+.9});await delay(150);await err(b,'lookout unavailable',()=>b.mark());
  b.move({...post,y:post.y+1});await delay(150);await err(b,'lookout unavailable',()=>b.mark());
  b.move(post,{pace:1});await delay(150);await err(b,'lookout unavailable',()=>b.mark());b.move(post,{menu:true});await delay(150);await err(b,'lookout unavailable',()=>b.mark());
  b.move(post,{blocked:true});await delay(150);await err(b,'lookout unavailable',()=>b.mark());b.move(post);await delay(150);await err(a,'invalid lookout intent',()=>a.mark({id:1}));await err(a,'invalid lookout intent',()=>a.mark({reward:100}));
  let from=b.messages.length;a.mark();await state(b,l=>l.ready[0]&&!l.visited,from);await err(a,'lookout already marked',()=>a.mark());
  a.move({...post,x:post.x-1});await state(b,l=>!l.ready[0],b.messages.length);a.move(post);await delay(150);a.mark();await state(b,l=>l.ready[0],b.messages.length);
  clearInterval(a.timer);a.pos=null;await state(b,l=>!l.ready[0],b.messages.length);a.move(post);a.start();await delay(150);a.mark();await state(b,l=>l.ready[0],b.messages.length);
  a.move(post,{menu:true});await state(b,l=>!l.ready[0],b.messages.length);a.move(post);await delay(150);a.mark();await state(b,l=>l.ready[0],b.messages.length);
  const token=b.token;b.ws.close();await state(a,(l,m)=>!l.ready[0]&&m.players.some(p=>p.id===1&&!p.connected),a.messages.length);await err(a,'lookout unavailable',()=>a.mark());
  b=client(url,token);await b.join();b.move(post);b.start();await delay(150);a.mark();await state(b,l=>l.ready[0],b.messages.length);from=a.messages.length;b.mark();const done=await state(a,l=>l.visited,from);assert.deepEqual(done.lookoutSouth,{visited:true,ready:[false,false]});assert.deepEqual((await b.wait(m=>m.type==='state'&&m.revision===done.revision)).lookoutSouth,done.lookoutSouth);
  await err(a,'lookout unavailable',()=>a.mark());a.move({...post,x:post.x-2});await delay(150);assert(a.state().lookoutSouth.visited);assert(a.state().lookout.visited);assert.deepEqual(disk(),bytes);assert.deepEqual(info(),saved);
  await close();url=await host(2,'resume');[a,b]=await pair(url);assert.deepEqual(a.state().lookout,{visited:false,ready:[false,false]});assert.equal(a.state().lookoutSouth,undefined);assert.deepEqual(disk(),bytes);assert.deepEqual(info(),saved);
  console.log('PASS '+(native?'packaged Android AAR':'desktop')+' two-client room-only southern cove visit: locked until survey and north, range/height/pace/menu/block, forged/duplicate rejection, stale/move/disconnect clear, shared completion, exact V2 and reset on host restart');
 }finally{if(h)await close();fs.rmSync(dir,{recursive:true,force:true});}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
