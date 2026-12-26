'use strict';
const WebSocket=require('ws'),WebSocketServer=WebSocket.Server;
const crypto=require('node:crypto');
const {createCoopRoom,ROOM_TICK_MS}=require('../../src/game/coopRoom.ts');
function startHost({host='127.0.0.1',port=8765,code=crypto.randomInt(100000,1000000).toString(),holdMs=12000,trainingAi=true,saveSession,onSaveError=console.error}={}){
  if(host!=='127.0.0.1'&&!/^(10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+)$/.test(host))throw Error('Bind loopback or explicit private LAN IP only');
  if(host.split('.').some(p=>+p>255))throw Error('Invalid IP');
  const room=createCoopRoom({code,holdMs,trainingAi,token:()=>crypto.randomBytes(24).toString('hex'),...(saveSession?{progress:saveSession.record().progress,onProgress:p=>{if(!saveSession.persist(p))onSaveError(saveSession.error());}}:{})});
  const server=new WebSocketServer({host,port,maxPayload:4096,perMessageDeflate:false});
  server.on('connection',ws=>{
    const conn={send:raw=>{if(ws.readyState===WebSocket.OPEN&&ws.bufferedAmount<65536)ws.send(raw);},close:(status,reason)=>ws.close(status,reason)};
    ws.on('error',()=>{});
    ws.on('message',raw=>room.receive(conn,raw.toString()));
    ws.on('close',()=>room.closed(conn));
    ws.missedPongs=0;ws.on('pong',()=>{ws.missedPongs=0;});
    room.open(conn);
  });
  const expiry=setInterval(room.expire,250),tick=setInterval(room.tick,ROOM_TICK_MS);
  const heartbeat=setInterval(()=>{for(const ws of server.clients){if(ws.missedPongs>=2)ws.terminate();else{ws.missedPongs++;ws.ping();}}},10000);
  server.on('close',()=>{clearInterval(heartbeat);clearInterval(expiry);clearInterval(tick);saveSession?.close();});
  return {server,code,close:()=>new Promise(resolve=>{room.stop();for(const ws of server.clients)ws.terminate();server.close(resolve)})};
}
module.exports={startHost};
if(require.main===module){
  const host=process.env.COOP_HOST||'127.0.0.1';
  const port=Number(process.env.COOP_PORT||8765);
  const args=process.argv.slice(2);let slotRaw=process.env.COOP_SAVE_SLOT,mode=process.env.COOP_SAVE_MODE;
  for(let i=0;i<args.length;i++){
    if(args[i]==='--slot'&&i+1<args.length)slotRaw=args[++i];
    else if(args[i]==='--create')mode='create';
    else if(args[i]==='--resume')mode='resume';
    else throw Error('Use --slot 1|2|3 --create or --resume');
  }
  const saveSession=slotRaw||mode?require('./save.cjs').desktopSave({dir:process.env.COOP_SAVE_DIR,slot:Number(slotRaw),mode}):undefined;
  let r;try{r=startHost({host,port,code:process.env.COOP_CODE,saveSession});}catch(e){saveSession?.close();throw e;}
  r.server.on('listening',()=>console.log('Local room:',host+':'+r.server.address().port,'code:',r.code));
  r.server.on('error',err=>{saveSession?.close();console.error(err.message);process.exitCode=1;});
  for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>r.close().then(()=>process.exit()));
}
