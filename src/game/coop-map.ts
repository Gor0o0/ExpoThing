import type {CoopEnemy,CoopLookout,CoopPeer,CoopSurvey,CoopWind,CoopRotors} from './coop';
import {COOP_LOOKOUT,COOP_SOUTH_LOOKOUT,COOP_REST_SITES,ROOM_ROTORS,SURVEY_POSTS,TRAINING_FOE,WIND_PADS,WEST_LINK_BOUNDS,WEST_JUMP_BOUNDS,SOUTH_SHELTER_JUMP_BOUNDS} from './coopRoom';
import {eastCoveNorthTrail,eastCoveSouthTrail} from './island';
// Schematic of the verified training/relay/western route, not a map of
// the whole rendered island. Positions are actual accepted host poses.
export const COOP_MAP={minX:-29,maxX:6,minZ:13,maxZ:40} as const;
// The optional East Cove map is a separate detailed view, so the existing
// west/training schematic retains its original legible scale. Only the
// tested walking centerline is shown; green jump rectangles remain west.
export type CoopMapRegion='west'|'east'|'rotors';
export const COOP_EAST_MAP={minX:-4,maxX:46,minZ:-12,maxZ:23} as const;
export const COOP_EAST_SOUTH_MAP={...COOP_EAST_MAP,minZ:-19} as const;
export const COOP_EAST_SOUTH_ROUTE= eastCoveSouthTrail;
export const COOP_EAST_ROUTE:readonly(readonly number[])[]=[[0,20],[5,18],[12,17],[20,12],[26,5],[29,-3],...eastCoveNorthTrail];
// Courtyard rotors are available after the battle, even before survey.
export const COOP_ROTOR_MAP={minX:-4,maxX:27,minZ:-7,maxZ:23} as const;
// Exact safe walking route exercised in coop-rotors; end points are on
// each mechanism's approach, never inside the collision radius.
export const COOP_ROTOR_ROUTE:readonly(readonly number[])[]=[[0,20],[5,18],[13,17],[18.5,14],[18.5,-3.35],[23.5,-3.35]];
export const coopMapBounds=(region:CoopMapRegion='west',south=false)=>region==='east'?(south?COOP_EAST_SOUTH_MAP:COOP_EAST_MAP):region==='rotors'?COOP_ROTOR_MAP:COOP_MAP;
export type CoopMapPoint={x:number;z:number};
export function coopMapPosition(p:CoopMapPoint,region:CoopMapRegion='west',south=false) {
 const {minX,maxX,minZ,maxZ}=coopMapBounds(region,south);
 const x=Math.min(maxX,Math.max(minX,p.x)),z=Math.min(maxZ,Math.max(minZ,p.z));
 return {x:x-minX,z:z-minZ,outside:x!==p.x||z!==p.z};
}
export const COOP_MAP_CORRIDORS=[{minX:-3.65,maxX:3.65,minZ:15.2,maxZ:21.8},...WEST_LINK_BOUNDS,WEST_JUMP_BOUNDS,SOUTH_SHELTER_JUMP_BOUNDS];
export type CoopMapMarker={id:string;name:string;point:CoopMapPoint;color:string;state?:string};
export function coopMapMarkers(foe:CoopEnemy|null,wind:CoopWind|null,survey:CoopSurvey|null):CoopMapMarker[]{
 const markers:CoopMapMarker[]=[{id:'training',name:'Учебный дух',point:foe&&foe.hp>0?foe:TRAINING_FOE,color:foe?.hp===0?'#91bda5':'#eaa38d',state:foe?.hp===0?'Побеждён':undefined}];
 WIND_PADS.forEach((point,i)=>markers.push({id:'wind-'+i,name:'Печать '+(i+1),point,color:wind?.pads[i]!=null?'#aaf4d1':'#c3c4f6',state:wind?.pads[i]!=null?'Активна':undefined}));
 if(survey?.unlocked)SURVEY_POSTS.forEach((point,i)=>markers.push({id:'survey-'+i,name:point.name,point,color:survey.stage>i?'#91bda5':'#f1cb85',state:survey.stage>i?'Исследован':undefined}));
 COOP_REST_SITES.forEach((point,i)=>markers.push({id:'rest-'+i,name:point.name,point,color:'#86dac9'}));
 return markers;
}
export function coopEastMapMarkers(lookout:CoopLookout|null,south:CoopLookout|null=null):CoopMapMarker[]{
 if(!lookout)return [];
 const start={x:COOP_EAST_ROUTE[0][0],z:COOP_EAST_ROUTE[0][1]};
 return [{id:'east-start',name:'Учебная зона',point:start,color:'#c3c4f6'},
  {id:'east-lookout',name:'Северный вид бухты',point:COOP_LOOKOUT,color:lookout.visited?'#91bda5':'#f1cb85',state:lookout.visited?'Посетили вместе':lookout.ready.some(Boolean)?'Ожидает напарника':'По желанию'},...(south&&lookout.visited?[{id:'east-south',name:'Южный вид бухты',point:COOP_SOUTH_LOOKOUT,color:south.visited?'#91bda5':'#f1cb85',state:south.visited?'Посетили вместе':south.ready.some(Boolean)?'Ожидает напарника':'По желанию'}]:[])];
}
export function coopRotorMapMarkers(rotors:CoopRotors|undefined):CoopMapMarker[]{
 if(!rotors)return [];
 return [{id:'rotor-start',name:'Учебная зона',point:{x:0,z:20},color:'#c3c4f6'},...ROOM_ROTORS.map((point,i)=>({id:'rotor-'+i,name:'Ротор '+(i+1),point,color:rotors[i]?'#91bda5':'#f1cb85',state:rotors[i]?'Запущен':'Не запущен'}))];
}
export function coopMapActorLabel(p:CoopPeer|null,region:CoopMapRegion='west',south=false){
 if(!p?.connected)return 'Не в сети';
 return (p.hp===0?'Выведен из боя':`HP ${p.hp}/5`)+(coopMapPosition(p,region,south).outside?' · за пределами схемы':'');
}

// Human-readable names for an invitation even when its target is in a
// different schematic tab. This never expands what the host accepts.
export function coopMapInviteLabel(id:string):string{
 const labels:Record<string,string>={'training':'Учебная зона','wind-0':'Печать 1','wind-1':'Печать 2','rest-0':'Чайная','rest-1':'Приют путника','survey-0':'Ближний пост','survey-1':'Западный пост','east-start':'Учебная зона','rotor-start':'Учебная зона','rotor-0':'Ротор 1','rotor-1':'Ротор 2','east-lookout':'Северный вид бухты','east-south':'Южный вид бухты'};
 return Object.hasOwn(labels,id)?labels[id]:'Известное место';
}
