import {requireOptionalNativeModule} from 'expo';
import {Platform} from 'react-native';
import {createCoopRoom,ROOM_TICK_MS,type RoomConnection} from './coopRoom';
import type {CoopSaveSlot,CoopSaveSession} from './coop-save';
type LanEvent={kind:string;id:number;data:string};
type LanModule={
  addresses():string[];token():string;code():string;requestPermission():Promise<{granted:boolean}>;
  start(host:string,port:number):Promise<number>;stopHost():Promise<void>;
  send(id:number,raw:string):void;close(id:number,code:number,reason:string):void;
  connect(id:number,url:string):Promise<void>;clientSend(id:number,data:string):void;clientClose(id:number):void;
  addListener(event:'onLanEvent',callback:(e:LanEvent)=>void):{remove():void};
};
const lan=Platform.OS==='android'?requireOptionalNativeModule<LanModule>('WindLan'):null;
export const nativeLanAvailable=!!lan;
export function nativeLanAddresses(){try{return lan?.addresses()??[];}catch{return [];}}
export async function nativeLanPermission(){return lan?(await lan.requestPermission()).granted:true;}
export type CoopSocket={
 readonly readyState:number;
 onopen:(()=>void)|null;
 onmessage:((e:{data:unknown})=>void)|null;
 onerror:(()=>void)|null;
 onclose:((reason?:string)=>void)|null;
 send(data:string):void;
 close():void;
};
let clientId=0;
function nativeSocket(url:string):CoopSocket{
  if(!lan)throw Error('Native module unavailable');const n=lan,id=++clientId;
  let state=0,ended=false;
  const finish=(reason?:string)=>{if(ended)return;ended=true;state=3;subscription.remove();socket.onclose?.(reason);};
  const socket:CoopSocket={
    get readyState(){return state;},
    onopen:null,onmessage:null,onerror:null,onclose:null,
    send:data=>{if(state===1)n.clientSend(id,data);},
    close:()=>{if(!ended){state=2;n.clientClose(id);finish();}},
  };
  const subscription=n.addListener('onLanEvent',e=>{
    if(e.kind==='suspended'){finish('suspended');return;}
    if(e.id!==id)return;
    if(e.kind==='clientOpen'){if(!ended){state=1;socket.onopen?.();}}
    else if(e.kind==='clientMessage'){if(state===1)socket.onmessage?.({data:e.data});}
    else if(e.kind==='clientError'){socket.onerror?.();}
    else if(e.kind==='clientClose')finish(e.data);
  });
  n.connect(id,url).then(()=>{if(ended)n.clientClose(id);},()=>{if(!ended){socket.onerror?.();finish();}});
  return socket;
}
export function makeCoopSocket(url:string):CoopSocket{
  if(lan)return nativeSocket(url);
  const ws=new WebSocket(url);
  const socket:CoopSocket={get readyState(){return ws.readyState;},send:data=>ws.send(data),close:()=>ws.close(),onopen:null,onmessage:null,onerror:null,onclose:null};
  ws.onopen=()=>socket.onopen?.();ws.onmessage=e=>socket.onmessage?.(e);ws.onerror=()=>socket.onerror?.();ws.onclose=e=>socket.onclose?.(e.reason);
  return socket;
}
export type NativeRoom={address:string;code:string;saveSlot:CoopSaveSlot;stop():Promise<void>};
export async function startNativeRoom(host:string,port:number,save:CoopSaveSession,onStop:()=>void,onSaveError:(reason:string)=>void):Promise<NativeRoom>{
  if(!lan)throw Error('Native module unavailable');
  const n=lan;
  if(host!=='127.0.0.1'&&!n.addresses().includes(host))throw Error('IP не принадлежит устройству');
  if(!await nativeLanPermission())throw Error('Доступ к локальной сети запрещён');
  const code=n.code(),room=createCoopRoom({code,token:()=>n.token(),progress:save.record().progress,onProgress:p=>{if(!save.persist(p))onSaveError(save.error()??'Ошибка сохранения');}});
  const peers=new Map<number,RoomConnection>();
  let stopped=false;let expiry:ReturnType<typeof setInterval>|undefined,tick:ReturnType<typeof setInterval>|undefined;
  const stop=async()=>{
    if(stopped)return;stopped=true;if(expiry)clearInterval(expiry);if(tick)clearInterval(tick);sub.remove();room.stop();save.close();peers.clear();await n.stopHost();onStop();
  };
  const sub=n.addListener('onLanEvent',e=>{
    if(stopped)return;
    if(e.kind==='open'){
      const id=e.id,conn={send:(raw:string)=>n.send(id,raw),close:(c:number,r:string)=>n.close(id,c,r)};
      peers.set(id,conn);room.open(conn);
    }else if(e.kind==='message'){const conn=peers.get(e.id);if(conn)room.receive(conn,e.data);}
    else if(e.kind==='close'){const conn=peers.get(e.id);if(conn){room.closed(conn);peers.delete(e.id);}}
    else if(e.kind==='suspended'||e.kind==='serverError')void stop();
  });
  try{
    const actual=await n.start(host,port);
    if(stopped)throw Error('Комната закрыта');
    expiry=setInterval(room.expire,250);tick=setInterval(room.tick,ROOM_TICK_MS);
    return {address:host+':'+actual,code,saveSlot:save.slot,stop};
  }catch(e){await stop();throw e;}
}
