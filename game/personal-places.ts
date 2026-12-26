import {CUSTOM_WAYPOINT_ID,customWaypointAt,type CustomWaypoint} from './custom-waypoint';
import {regionForPosition,WORLD_MAP} from './world-regions';
import {centerMapPlayer,type MapView} from './map-view';
import {waypointGuidance,type WaypointWorld} from './waypoint';
export const PLACE_LIMIT=5;
export const PLACE_NAME_LIMIT=32;
export type PersonalPlace=CustomWaypoint&{id:number;name?:string};
// Names are optional labels, never coordinates/identifiers. Treat malformed
// saved values as unnamed without losing the underlying bookmark.
export function normalizePlaceName(raw:unknown):string|undefined{
  if(typeof raw!=='string')return undefined;
  // Strip nonprinting control/bidi overrides while preserving ordinary
  // multilingual text and emoji, then keep a bounded, single-line label.
  const text=raw.slice(0,4096).replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g,' ').replace(/\s+/gu,' ').trim();
  return Array.from(text).slice(0,PLACE_NAME_LIMIT).join('').trim()||undefined;
}
export const placeLabel=(p:PersonalPlace)=>p.name||'Место '+p.id;
export type PlaceAddStatus='added'|'duplicate'|'full'|'invalid';
export const samePlace=(a:CustomWaypoint,b:CustomWaypoint)=>a.zone===b.zone&&Math.hypot(a.x-b.x,a.z-b.z)<.35;
const validId=(id:unknown):id is number=>typeof id==='number'&&Number.isInteger(id)&&id>=1&&id<=PLACE_LIMIT;
function validPoint(raw:unknown,mainComplete:boolean):CustomWaypoint|null{
  if(!raw||typeof raw!=='object')return null;
  const p=raw as Partial<CustomWaypoint>;
  if(typeof p.x!=='number'||typeof p.z!=='number'||!Number.isFinite(p.x+p.z))return null;
  const point=customWaypointAt(p.x,p.z,mainComplete);
  return point&&point.zone===p.zone?point:null;
}
// Old slots have no places at all. Damage to this optional field cannot
// discard a valid quest ledger, formation, waypoint or other settings.
export function validatePlaces(raw:unknown,mainComplete:boolean):PersonalPlace[]{
  if(!Array.isArray(raw))return [];
  const places:PersonalPlace[]=[];
  // Bounded validation, even on a malformed hand-edited save.
  for(const item of raw.slice(0,40)){
    if(!item||!validId(item.id)||places.some(p=>p.id===item.id))continue;
    const point=validPoint(item,mainComplete);
    if(!point||places.some(p=>samePlace(p,point)))continue;
    const name=normalizePlaceName(item.name);
    places.push({...point,id:item.id,...(name?{name}:{})});
    if(places.length===PLACE_LIMIT)break;
  }
  return places.sort((a,b)=>a.id-b.id);
}
export function decodePlaces(raw:unknown,mainComplete:boolean):PersonalPlace[]{
  try{return typeof raw==='string'&&raw.length<=4096?validatePlaces(JSON.parse(raw),mainComplete):[];}
  catch{return [];}
}
export function encodePlaces(places:readonly PersonalPlace[],mainComplete:boolean):string|null{
  const verified=validatePlaces(places,mainComplete);
  return verified.length?JSON.stringify(verified):null;
}
export function addPersonalPlace(places:readonly PersonalPlace[],raw:CustomWaypoint,mainComplete:boolean):{status:PlaceAddStatus;places:readonly PersonalPlace[]}{
  const point=validPoint(raw,mainComplete);
  if(!point)return {status:'invalid',places};
  if(places.some(p=>samePlace(p,point)))return {status:'duplicate',places};
  const id=Array.from({length:PLACE_LIMIT},(_,i)=>i+1).find(n=>!places.some(p=>p.id===n));
  if(id===undefined||places.length>=PLACE_LIMIT)return {status:'full',places};
  return {status:'added',places:[...places,{...point,id}].sort((a,b)=>a.id-b.id)};
}
export function renamePersonalPlace(places:readonly PersonalPlace[],id:number,raw:unknown):readonly PersonalPlace[]{
  const place=places.find(p=>p.id===id);
  if(!place)return places;
  const name=normalizePlaceName(raw);
  if(name===place.name)return places;
  const next:PersonalPlace={id:place.id,x:place.x,z:place.z,zone:place.zone,...(name?{name}:{})};
  return places.map(p=>p.id===id?next:p);
}
export function removePersonalPlace(places:readonly PersonalPlace[],id:number):readonly PersonalPlace[]{
  return places.some(p=>p.id===id)?places.filter(p=>p.id!==id):places;
}
export const placeRegion=(p:CustomWaypoint)=>regionForPosition(p.zone,p.x,p.z).name;

// Read-only review of a saved place. Reuse the same navigable destination
// as its optional waypoint, but never choose a waypoint or change the save.
// The returned view shows the final location, not the intervening gate.
export function reviewPersonalPlace(view:MapView,world:Omit<WaypointWorld,'yaw'>,place:PersonalPlace){
  const point=validPoint(place,world.mainComplete);
  if(!point)return null;
  const guide=waypointGuidance({...world,yaw:0},CUSTOM_WAYPOINT_ID,point);
  if(!guide)return null;
  return {view:centerMapPlayer(view,point.x-WORLD_MAP.minX,point.z-WORLD_MAP.minZ),distance:guide.distance,throughGate:guide.throughGate};
}
