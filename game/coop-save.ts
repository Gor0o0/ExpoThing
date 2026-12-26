// Host-owned training + bounded two-post survey checkpoint. Never serialized as a client command,
// never stored in the solo progress namespace or in guest storage.
export type CoopSaveSlot=1|2|3;
export const COOP_SAVE_SLOTS=[1,2,3] as const;
export type CoopProgress={foeHp:number;relayCompleted:boolean;survey?:1|2};
export const FRESH_COOP_PROGRESS:CoopProgress={foeHp:6,relayCompleted:false};
export type CoopSaveRecord={version:1|2;slot:CoopSaveSlot;revision:number;createdAt:number;updatedAt:number;progress:CoopProgress};
export type CoopSlotInfo={slot:CoopSaveSlot;status:'empty'|'corrupt';record:null}|{slot:CoopSaveSlot;status:'ready';record:CoopSaveRecord};
export type CoopStorage={read(key:string):string|null;write(key:string,value:string):void};
export type CoopSaveSession={slot:CoopSaveSlot;record():CoopSaveRecord;persist(progress:CoopProgress):boolean;close():void;error():string|null};
export const coopSaveKey=(slot:CoopSaveSlot,generation:'a'|'b')=>'wind-island:coop:v1:slot:'+slot+':'+generation;
const integer=(v:unknown,min:number,max:number):v is number=>Number.isSafeInteger(v)&&typeof v==='number'&&v>=min&&v<=max;
export const validCoopSlot=(n:unknown):n is CoopSaveSlot=>n===1||n===2||n===3;
const exact=(v:object,keys:string[])=>Object.keys(v).length===keys.length&&keys.every(k=>Object.prototype.hasOwnProperty.call(v,k));
export function validCoopProgress(v:unknown):v is CoopProgress{
  if(!v||typeof v!=='object')return false;
  const p=v as CoopProgress;
  return (exact(p,['foeHp','relayCompleted'])||exact(p,['foeHp','relayCompleted','survey'])&&(p.survey===1||p.survey===2)&&p.relayCompleted===true)&&integer(p.foeHp,0,6)&&typeof p.relayCompleted==='boolean'&&(!p.relayCompleted||p.foeHp===0);
}
export function decodeCoopSave(raw:string|null,slot:CoopSaveSlot):CoopSaveRecord|null{
  if(raw===null||typeof raw!=='string'||raw.length>1024)return null;
  try{
    const r=JSON.parse(raw) as CoopSaveRecord;
    if(!r||typeof r!=='object'||!exact(r,['version','slot','revision','createdAt','updatedAt','progress'])||(r.version!==1&&r.version!==2)||r.slot!==slot||!integer(r.revision,0,Number.MAX_SAFE_INTEGER-1)||!integer(r.createdAt,0,8640000000000000)||!integer(r.updatedAt,r.createdAt,8640000000000000)||!validCoopProgress(r.progress)||(r.version===1?r.progress.survey!==undefined:r.progress.survey===undefined))return null;
    return r;
  }catch{return null;}
}
const sameProgress=(a:CoopProgress,b:CoopProgress)=>a.foeHp===b.foeHp&&a.relayCompleted===b.relayCompleted&&(a.survey??0)===(b.survey??0);
const regresses=(newer:CoopSaveRecord,older:CoopSaveRecord)=>newer.version<older.version||newer.updatedAt<older.updatedAt||newer.progress.foeHp>older.progress.foeHp||older.progress.relayCompleted&&!newer.progress.relayCompleted||(newer.progress.survey??0)<(older.progress.survey??0)||(newer.progress.survey??0)>(older.progress.survey??0)+1;
const future=(raw:string|null)=>{try{const p=raw&&JSON.parse(raw);return !!p&&typeof p.version==='number'&&p.version>2;}catch{return false;}};
const same=(a:CoopSaveRecord,b:CoopSaveRecord)=>a.version===b.version&&a.slot===b.slot&&a.revision===b.revision&&a.createdAt===b.createdAt&&a.updatedAt===b.updatedAt&&sameProgress(a.progress,b.progress);
function scan(storage:CoopStorage,slot:CoopSaveSlot):{info:CoopSlotInfo;generation:'a'|'b'|null}{
  const ra=storage.read(coopSaveKey(slot,'a')),rb=storage.read(coopSaveKey(slot,'b'));
  const a=decodeCoopSave(ra,slot),b=decodeCoopSave(rb,slot);
  if(future(ra)||future(rb))return {info:{slot,status:'corrupt',record:null},generation:null};
  // Preserve unreadable/conflicting records rather than silently erase them.
  if(a&&b&&((a.revision===b.revision&&!same(a,b))||a.createdAt!==b.createdAt||Math.abs(a.revision-b.revision)>1||(a.revision>b.revision&&regresses(a,b))||(b.revision>a.revision&&regresses(b,a))))return {info:{slot,status:'corrupt',record:null},generation:null};
  const generation=a&&(!b||a.revision>=b.revision)?'a':b?'b':null;
  if(generation)return {info:{slot,status:'ready',record:(generation==='a'?a:b)!},generation};
  return {info:{slot,status:ra===null&&rb===null?'empty':'corrupt',record:null},generation:null};
}
export function listCoopSaves(storage:CoopStorage):CoopSlotInfo[]{
  return COOP_SAVE_SLOTS.map(slot=>scan(storage,slot).info);
}
const clone=(r:CoopSaveRecord):CoopSaveRecord=>({...r,progress:{...r.progress}});
export function openCoopSave(storage:CoopStorage,slot:CoopSaveSlot,mode:'create'|'resume',now=Date.now):CoopSaveSession{
  if(!validCoopSlot(slot)||(mode!=='create'&&mode!=='resume'))throw Error('Неверный слот кооператива');
  const {info}=scan(storage,slot);
  if(mode==='create'&&info.status!=='empty')throw Error('Этот слот уже занят или повреждён');
  if(mode==='resume'&&info.status!=='ready')throw Error('Нет действительного сохранения');
  let state:CoopSaveRecord;
  const write=(r:CoopSaveRecord,g:'a'|'b')=>{
    const key=coopSaveKey(slot,g);storage.write(key,JSON.stringify(r));
    const read=decodeCoopSave(storage.read(key),slot);
    if(!read||!same(read,r))throw Error('Сохранение не подтверждено');
  };
  if(mode==='create'){
    const createdAt=now();state={version:1,slot,revision:0,createdAt,updatedAt:createdAt,progress:{...FRESH_COOP_PROGRESS}};
    write(state,'a');
  }else state=clone(info.record!);
  let closed=false,failure:string|null=null;
  return {
    slot,record:()=>clone(state),error:()=>failure,close:()=>{closed=true;},
    persist(progress){
      if(closed||failure)return false;
      if(!validCoopProgress(progress)||progress.foeHp>state.progress.foeHp||state.progress.relayCompleted&&!progress.relayCompleted||(progress.survey??0)<(state.progress.survey??0)||(progress.survey??0)>(state.progress.survey??0)+1){failure='Недопустимый прогресс кооператива';return false;}
      if(sameProgress(progress,state.progress))return true;
      try{
        const current=scan(storage,slot);
        // No stale host overwrites a newer save. Keep the prior valid record
        // intact even if the second write is interrupted (A/B generations).
        if(current.info.status!=='ready'||!same(current.info.record,state))throw Error('Слот изменился в другой комнате');
        const next:CoopSaveRecord={...state,version:progress.survey?2:1,revision:state.revision+1,updatedAt:Math.max(state.updatedAt,now()),progress:{...progress}};
        const target=current.generation==='a'?'b':'a';
        write(next,target);state=next;
        return true;
      }catch(e){failure=e instanceof Error?e.message:'Ошибка сохранения';return false;}
    }
  };
}
