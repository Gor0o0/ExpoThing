import { type JournalEntry,type JournalQuest } from './journal';
import { type ExplorationState, type MapMarker } from './exploration-map';
import { NORTH_SENTRY, NORTH_TRIAL } from './northern-watch';
import { KEEPER } from './quest';
import { waypointMarkers,waypointTargetRows } from './waypoint';
import type {TravelZone} from './travel';

// Manual journal destinations never enumerate hidden items: candidates must
// already be visible and eligible for the existing map waypoint system.
export function journalWaypoint(s:ExplorationState,id:JournalQuest):MapMarker|null{
  const side=(stage:string|undefined,npc:string,target:(m:MapMarker)=>boolean)=>
    stage==='complete'?null:stage==='seeking'?target:(m:MapMarker)=>m.id===npc;
  const predicate=id==='main'?(s.mainComplete?null:(m:MapMarker)=>m.id==='shrine'||m.kind==='crystal'&&m.category==='objectives'):
    id==='keeper'?side(s.keeperQuest,'keeper',m=>m.id==='crystal-'+KEEPER.crystal):
    id==='mechanic'?side(s.mechanicQuest,'mechanic',m=>m.id==='station'):
    id==='amber-camp'?side(s.amberQuest,'amber-camp',m=>m.id==='amber-satchel'):
    id==='observation'?side(s.observationQuest??'offered','observer',m=>m.kind==='observation'):
    s.observationQuest==='complete'?side(s.northQuest??'offered','observer',m=>
      m.kind==='sentry'&&!((s.northMask??0)&NORTH_SENTRY)||m.id==='combat-trial-start'&&!((s.northMask??0)&NORTH_TRIAL)):null;
  if(!predicate||!Number.isFinite(s.x+s.z))return null;
  let best:MapMarker|null=null,dist=Infinity;
  for(const marker of waypointMarkers(s)){
    if(!predicate(marker))continue;
    const d=Math.hypot(marker.x-s.x,marker.z-s.z);
    if(d<dist){best=marker;dist=d;}
  }
  return best;
}

// A selected map destination is independent from whether its explanatory
// hint is expanded. Both journal controls use the same single waypoint.
export function toggleJournalWaypoint(target:MapMarker|null,current:string|null):string|null{
  return target?(current===target.id?null:target.id):current;
}

// Optional review of the filtered, already-known journal entries. Default
// mode preserves their exact authored/ready-first order. Nearby mode uses
// the same local/next-gate ranking as the map, never a secret enumeration
// or a promise of path length. Entries sharing one target retain their
// existing order; completed/unavailable targets stay at the end.
export function journalTargetRows(s:ExplorationState&{travelZone:TravelZone},entries:readonly JournalEntry[],nearby=false){
  const rows=entries.map((entry,index)=>({entry,target:journalWaypoint(s,entry.id),index}));
  if(!nearby)return rows.map(({entry,target})=>({entry,target,distance:null as number|null,throughGate:false}));
  const ranked=waypointTargetRows(s,rows.flatMap(row=>row.target?[row.target]:[]),true);
  const ranks=new Map<string,{rank:number;distance:number;throughGate:boolean}>();
  ranked.forEach((row,rank)=>{if(!ranks.has(row.id))ranks.set(row.id,{rank,distance:row.distance,throughGate:row.throughGate});});
  return rows.map(row=>({...row,review:row.target?ranks.get(row.target.id):undefined}))
    .sort((a,b)=>(a.review?.rank??Infinity)-(b.review?.rank??Infinity)||a.index-b.index)
    .map(({entry,target,review})=>({entry,target,distance:review?.distance??null,throughGate:review?.throughGate??false}));
}
