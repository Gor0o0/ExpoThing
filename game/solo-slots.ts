import {decodeProgress,encodeProgress,type Progress} from './currency';
import {coinBalance} from './currency';
import {validateMain,mainCrystalCount} from './objective';
import {decodeFormation,validateFormation,type Formation} from './party';
import {validateTrack,type SideTrack} from './journal';
import {decodeSavedWaypoint,encodeSavedWaypoint,type WaypointSelection,type WaypointWorld} from './waypoint';
import {decodePlaces,encodePlaces,type PersonalPlace} from './personal-places';

export const SOLO_SLOT_IDS=[1,2,3] as const;
export type SoloSlotId=typeof SOLO_SLOT_IDS[number];
export type SlotIO={read:(key:string,extension?:'json'|'txt')=>string|null;write:(key:string,value:string)=>void};
export const slotKey=(id:SoloSlotId,bank:0|1)=>'expothing-solo-v1-slot-'+id+'-'+(bank===0?'a':'b');
const LEGACY_PROGRESS='expothing-keeper-quest-v1',LEGACY_PARTY='expothing-party-v1',LEGACY_WAYPOINT='expothing-map-waypoint-v1',LEGACY_TRACK='expothing-journal-tracking-v1';
type Payload={progress:string;party:string|null;waypoint:string|null;tracking:string|null;places?:string|null;createdAt:number;updatedAt:number;imported:boolean};
type RecordEntry={v:1;revision:number;payload:Payload|null};
export type SlotView={id:SoloSlotId;status:'empty'|'saved'|'damaged'|'legacy';record:RecordEntry|null;bank:0|1|null;recovered:boolean};
const goodDate=(v:unknown):v is number=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=0&&v<=8640000000000000;
const nullableText=(v:unknown)=>typeof v==='string'||v===null;
export function isLegacyProgress(raw:string|null):raw is string{
  try{const p=JSON.parse(raw??'null');return Number.isInteger(p?.v)&&p.v>=1&&p.v<=9&&['offered','seeking','return','complete'].includes(p.keeper)&&
    (p.v===1||(typeof p.currency==='object'&&p.currency!==null&&Array.isArray(p.currency.spirits)&&Number.isInteger(p.currency.ground)&&p.currency.ground>=0));}catch{return false;}
}
function parse(raw:string|null):RecordEntry|null{
  try{const a=JSON.parse(raw??'null');if(a?.v!==1||!Number.isSafeInteger(a.revision)||a.revision<1)return null;
    const p=a.payload;
    if(p===null)return a;
    if(!p||!isLegacyProgress(p.progress)||!nullableText(p.party)||!nullableText(p.waypoint)||!nullableText(p.tracking)||!goodDate(p.createdAt)||!goodDate(p.updatedAt)||p.updatedAt<p.createdAt||typeof p.imported!=='boolean')return null;
    return a;
  }catch{return null;}
}
// Alternating durable records: a failed/interrupted native file write cannot
// erase the previous valid generation. The web adapter uses atomic setItem.
// A tombstone prevents deliberately deleted migrated saves reappearing later.
export class SoloSlotStore {
  constructor(private io:SlotIO,private now:()=>number=Date.now){}
  private read(key:string,extension:'json'|'txt'='json'){return this.io.read(key,extension);}
  private scan(id:SoloSlotId):SlotView{
    let raw0:string|null=null,raw1:string|null=null,bad0=false,bad1=false;
    try{raw0=this.read(slotKey(id,0));}catch{bad0=true;}
    try{raw1=this.read(slotKey(id,1));}catch{bad1=true;}
    const a=parse(raw0),b=parse(raw1);
    bad0||=raw0!==null&&!a;bad1||=raw1!==null&&!b;
    if(a||b){
      const bank:0|1=a&&(!b||a.revision>=b.revision)?0:1,record=(bank===0?a:b)!;
      return {id,status:record.payload?'saved':'empty',record,bank,recovered:bad0||bad1};
    }
    return {id,status:bad0||bad1?'damaged':'empty',record:null,bank:null,recovered:false};
  }
  private commit(view:SlotView,payload:Payload|null):SlotView|null{
    const bank= view.bank===0?1:0;
    const record:RecordEntry={v:1,revision:(view.record?.revision??0)+1,payload};
    const value=JSON.stringify(record),key=slotKey(view.id,bank);
    try{this.io.write(key,value);if(this.read(key)!==value)return null;return {id:view.id,status:payload?'saved':'empty',record,bank,recovered:false};}
    catch{return null;}
  }
  private legacy(id:SoloSlotId):SlotView|null{
    let progress:string|null;
    try{progress=this.read(LEGACY_PROGRESS);}catch{return {id,status:'damaged',record:null,bank:null,recovered:false};}
    if(progress===null)return null;
    if(!isLegacyProgress(progress))return {id,status:'damaged',record:null,bank:null,recovered:false};
    const safe=(key:string,ext:'json'|'txt'='json')=>{try{return this.read(key,ext);}catch{return null;}};
    const createdAt=this.now(),payload={progress,party:safe(LEGACY_PARTY),waypoint:safe(LEGACY_WAYPOINT),tracking:safe(LEGACY_TRACK,'txt'),createdAt,updatedAt:createdAt,imported:true};
    return {id,status:'legacy',record:{v:1,revision:0,payload},bank:null,recovered:false};
  }
  inspect(id:SoloSlotId):SlotView{
    const view=this.scan(id);
    // If a migration was interrupted and no valid bank exists yet, the old
    // save is the untouched recovery source. Never resurrect behind tombstone.
    if(id===1&&!view.record){
      const legacy=this.legacy(id);
      if(legacy?.status==='legacy')return this.commit(legacy,legacy.record!.payload)??legacy;
      if(legacy?.status==='damaged'&&view.status==='empty')return legacy;
    }
    return view;
  }
  list(){return SOLO_SLOT_IDS.map(id=>this.inspect(id));}
  create(id:SoloSlotId):SlotView|null{
    const view=this.inspect(id);
    if(view.status!=='empty')return null;
    const now=this.now();
    return this.commit(view,{progress:encodeProgress(decodeProgress(null)),party:null,waypoint:null,tracking:null,createdAt:now,updatedAt:now,imported:false});
  }
  // Deletion requires explicit confirmation, including a damaged slot.
  remove(id:SoloSlotId,confirmed:boolean):boolean{
    if(!confirmed)return false;
    const view=this.inspect(id);
    if(view.status==='empty')return false;
    const tombstone=this.commit(view,null);
    if(!tombstone)return false;
    // Mirror a confirmed deletion into the other bank too, so corruption
    // of a single bank cannot revive the deliberately deleted world.
    this.commit(tombstone,null);return true;
  }
  // Save only when opening a previously valid session. Do not silently
  // overwrite a newer generation (e.g. another tab or deleted slot).
  save(view:SlotView,payload:Payload):SlotView|null{
    const current=this.scan(view.id);
    if(view.status==='legacy'&&!current.record)return this.commit(view,{...payload,updatedAt:Math.max(payload.updatedAt,this.now())});
    if(current.status!=='saved'||current.record?.revision!==view.record?.revision||current.bank!==view.bank)return null;
    return this.commit(current,{...payload,updatedAt:Math.max(payload.updatedAt,this.now())});
  }
}
export class SoloSession {
  private view:SlotView;
  private payload:Payload;
  private pending=false;
  constructor(private store:SoloSlotStore,view:SlotView){
    if(!view.record?.payload)throw Error('No solo save');
    this.view=view;this.payload={...view.record.payload};
    this.pending=view.status==='legacy';
  }
  get id(){return this.view.id;}
  get dirty(){return this.pending;}
  get progress(){return decodeProgress(this.payload.progress);}
  get party(){return decodeFormation(this.payload.party);}
  get tracking(){return validateTrack(this.payload.tracking);}
  waypoint(world:WaypointWorld){return decodeSavedWaypoint(this.payload.waypoint,world);}
  places(mainComplete:boolean){return decodePlaces(this.payload.places,mainComplete);}
  private edit<K extends 'progress'|'party'|'waypoint'|'tracking'|'places'>(key:K,value:Payload[K]){
    if(this.payload[key]!==value){this.payload={...this.payload,[key]:value};this.pending=true;}
    return this.flush();
  }
  saveProgress(value:Progress){return this.edit('progress',encodeProgress(value));}
  saveParty(value:Formation){return this.edit('party',JSON.stringify(validateFormation(value)));}
  saveWaypoint(value:WaypointSelection|null){return this.edit('waypoint',encodeSavedWaypoint(value));}
  saveTracking(value:SideTrack){return this.edit('tracking',validateTrack(value));}
  savePlaces(value:readonly PersonalPlace[],mainComplete:boolean){return this.edit('places',encodePlaces(value,mainComplete));}
  flush(){
    if(!this.pending)return true;
    const view=this.store.save(this.view,this.payload);
    if(!view?.record?.payload)return false;
    this.view=view;this.payload={...view.record.payload};this.pending=false;return true;
  }
}
export function slotSummary(view:SlotView){
  const payload=view.record?.payload;
  if(!payload)return null;
  const p=decodeProgress(payload.progress),main=validateMain(p.main);
  return {main:mainCrystalCount(main.crystals),unlocked:main.complete,coins:coinBalance(p.keeper,p.currency,p.mechanic,p.trial,p.observation,p.combatTrial,p.northQuest,p.windCache,p.isletVanes,p.eastLanterns,p.amberQuest),updatedAt:payload.updatedAt,imported:payload.imported};
}
