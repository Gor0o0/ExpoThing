import {TERRACE_WIND_ROUTES} from './terrace-wind';
import {EAST_LANTERNS} from './east-lanterns';
import {defaultMapFilters,explorationMarkers,type ExplorationState,type MapMarker} from './exploration-map';
import {enemySpawns,hubTravelGate,isletTravelGate} from './island';
import {travelCrystalIndex,type TravelZone} from './travel';
import {CUSTOM_WAYPOINT_ID,CUSTOM_WAYPOINT_LABEL,customWaypointAt,type CustomWaypoint} from './custom-waypoint';
import {restWaypointForId} from './rest-waypoint';

export type WaypointWorld=ExplorationState&{travelZone:TravelZone;yaw:number};
export function waypointEligible(m:MapMarker){
  // A locked NPC is an offered quest (not inaccessible); other locked
  // markers are not valid destinations until their real prereq is met.
  if(m.state==='done'||m.state==='locked'&&m.category!=='npc')return false;
  // Trial enemies reuse transient array IDs; never silently retarget them.
  if(m.category==='spirits'){
    const id=Number(m.id.slice(7));
    return Number.isInteger(id)&&id>=0&&id<enemySpawns.length;
  }
  return true;
}
export function waypointLabel(m:MapMarker){
  switch(m.kind){
    case 'crystal':return (m.category==='objectives'?'Основной кристалл':'Кристалл')+' '+(Number(m.id.slice(8))+1);
    case 'shrine':return 'Святилище ветра';
    case 'amber-camp':return 'Орин · ветровой лагерь';
    case 'amber-satchel':return 'Потерянная сумка';
    case 'keeper':return 'Аля';
    case 'mechanic':return 'Миро';
    case 'observer':return 'Лея';
    case 'station':return 'Ветряная станция';
    case 'puzzle':return 'Механизм '+(Number(m.id.slice(7))+1);
    case 'trial':return m.id==='trial-next'?'Следующий флажок':'Начало забега';
    case 'observation':return 'Флажок '+(Number(m.id.slice(12))+1);
    case 'travel':return m.id==='islet-travel'?'Врата на площадь':'Врата на островок';
    case 'sentry':return 'Ветряной страж';
    case 'spirit':return 'Дух '+(Number(m.id.slice(7))+1);
    case 'combat-trial':return 'Испытание духов';
    case 'wind-cache':return 'Ветряной тайник';
    case 'wind-cache-target':return 'Воздушное кольцо';
    case 'terrace-wind':return TERRACE_WIND_ROUTES.find(p=>p.id===m.id)?.name??'Ветровая тропа';
    case 'east-lantern':return EAST_LANTERNS[Number(m.id.slice(13))]?.name??'Путевой огонь';
    case 'islet-vane':return m.id==='islet-vane-0'?'Западный флюгер':'Восточный флюгер';
  }
}
export const waypointMarkers=(s:ExplorationState)=>explorationMarkers(s,defaultMapFilters()).filter(waypointEligible);
const markerOnIslet=(marker:MapMarker)=>marker.id==='islet-travel'||marker.kind==='islet-vane'||marker.id==='crystal-'+travelCrystalIndex;
type WaypointPosition={x:number;z:number};
function navigationTarget(s:ExplorationState&{travelZone:TravelZone},target:WaypointPosition,islet:boolean){
  const throughGate=(s.travelZone==='islet')!==islet;
  if(throughGate&&!s.mainComplete)return null;
  const to=throughGate?(s.travelZone==='islet'?isletTravelGate:hubTravelGate):target;
  const dx=to.x-s.x,dz=to.z-s.z;
  if(!Number.isFinite(dx+dz))return null;
  return {dx,dz,distance:Math.hypot(dx,dz),throughGate};
}
// Only markers already visible under the user's filters are considered.
// Use real distance to the next navigable destination without pretending
// the gate distance is a route length to the destination on another island.
export function waypointTargetRows(s:ExplorationState&{travelZone:TravelZone},visible:readonly MapMarker[],nearest=false){
  const rows=visible.flatMap(marker=>{
    if(!waypointEligible(marker))return [];
    const route=navigationTarget(s,marker,markerOnIslet(marker));
    return route?[{id:marker.id,label:waypointLabel(marker),distance:Math.round(route.distance),throughGate:route.throughGate,actualDistance:route.distance}]:[];
  });
  // Prioritize local targets (not the artificially short distance to a
  // gate); equal-distance/shared-gate targets retain their authored order.
  if(nearest)rows.sort((a,b)=>Number(a.throughGate)-Number(b.throughGate)||a.actualDistance-b.actualDistance);
  return rows.map(({id,label,distance,throughGate})=>({id,label,distance,throughGate}));
}
export function waypointGuidance(s:WaypointWorld,id:string|null,point?:CustomWaypoint|null){
  if(!id)return null;
  const manual=id===CUSTOM_WAYPOINT_ID&&point?customWaypointAt(point.x,point.z,s.mainComplete):null;
  const rest=restWaypointForId(id);
  const marker=id===CUSTOM_WAYPOINT_ID||rest?null:waypointMarkers(s).find(m=>m.id===id);
  if(!manual&&!marker&&!rest)return null;
  const islet=manual?manual.zone==='islet':rest?false:markerOnIslet(marker!);
  const route=navigationTarget(s,manual??rest??marker!,islet);
  if(!route||!Number.isFinite(s.yaw))return null;
  const {dx,dz,distance,throughGate:crossing}=route,angle=Math.atan2(dx,-dz)-s.yaw;
  return {id,label:manual?CUSTOM_WAYPOINT_LABEL:rest?.label??waypointLabel(marker!),distance:Math.round(distance),angle:angle*180/Math.PI,throughGate:crossing,near:rest&&!crossing?distance<=rest.r:distance<1.6};
}

// The map can reveal only an explicitly selected, still-valid target.
// Show the final destination on the map even when guidance points toward
// the gate in the player's current island; use the same guidance distance.
export function activeMapWaypoint(s:ExplorationState&{travelZone:TravelZone},id:string|null,point?:CustomWaypoint|null){
  const guidance=waypointGuidance({...s,yaw:0},id,point);
  if(!guidance)return null;
  const target=id===CUSTOM_WAYPOINT_ID&&point?customWaypointAt(point.x,point.z,s.mainComplete):restWaypointForId(id)??waypointMarkers(s).find(m=>m.id===id);
  if(!target)return null;
  return {x:target.x,z:target.z,label:guidance.label,distance:guidance.distance,throughGate:guidance.throughGate};
}

// A selection is UI navigation, not a world-save objective. Moving enemies
// and per-attempt trial markers can still be followed during a session, but
// must never silently rebind to another target after a fresh start.
export type WaypointSelection={id:string;point?:CustomWaypoint};
function persistentWaypointId(id:string){
  return id!=='trial-next'&&id!=='wind-cache-target'&&!id.startsWith('spirit-');
}
export function encodeSavedWaypoint(selection:WaypointSelection|null):string|null{
  if(!selection||!persistentWaypointId(selection.id))return null;
  if(selection.id!==CUSTOM_WAYPOINT_ID)return JSON.stringify({id:selection.id});
  const p=selection.point;
  const point=p?customWaypointAt(p.x,p.z,true):null;
  return point&&point.zone===p?.zone?JSON.stringify({id:CUSTOM_WAYPOINT_ID,point}):null;
}
export function decodeSavedWaypoint(raw:string|null,world:WaypointWorld):WaypointSelection|null{
  try{
    if(!raw)return null;
    const value=JSON.parse(raw);
    if(!value||typeof value.id!=='string'||!persistentWaypointId(value.id))return null;
    if(value.id===CUSTOM_WAYPOINT_ID){
      const p=value.point;
      if(!p||typeof p.x!=='number'||typeof p.z!=='number')return null;
      const point=customWaypointAt(p.x,p.z,world.mainComplete);
      if(!point||point.zone!==p.zone||!waypointGuidance(world,value.id,point))return null;
      return {id:CUSTOM_WAYPOINT_ID,point};
    }
    // Read through the same public/eligible markers and optional rest points as the actual map.
    // Completed/locked/undiscovered destinations are discarded on load.
    return waypointGuidance(world,value.id)?{id:value.id}:null;
  }catch{return null;}
}
