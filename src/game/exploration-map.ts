import { radius, pathX, crystalPositions, platforms, houses, mills, trees, restNook, windStation, windTrail, mossGrotto, skyIslet, hubPlaza, oceanIslet, satelliteCrystal, satelliteLift, satelliteTrees, height, windPuzzle, puzzleMechanisms, puzzleReward, traversalTrial, trialCheckpoints, observationPosts, travelIslet, travelCrystal, hubTravelGate, isletTravelGate } from './island';
import { MAIN_CRYSTALS, MAIN_SHRINE, mainReady } from './objective';
import { KEEPER, type KeeperQuest } from './quest';
import { MECHANIC, type MechanicQuest } from './mechanic';
import { LEIA, type ObservationQuest } from './observation';
import type { EnemyMarker } from './minimap';

export const MAP_CENTER=56;
export const mapX=(x:number)=>MAP_CENTER+x;
export const mapY=(z:number)=>MAP_CENTER+z;
export type MapFilter='objectives'|'npc'|'crystals'|'spirits';
export const MAP_FILTERS:readonly {id:MapFilter;label:string}[]=[{id:'objectives',label:'Цели'},{id:'npc',label:'NPC'},{id:'crystals',label:'Кристаллы'},{id:'spirits',label:'Духи'}];
export type MapFilters=Record<MapFilter,boolean>;
export const defaultMapFilters=():MapFilters=>({objectives:true,npc:true,crystals:true,spirits:true});
export type MapMarker={id:string;x:number;z:number;category:MapFilter;kind:'crystal'|'shrine'|'keeper'|'mechanic'|'station'|'spirit'|'puzzle'|'trial'|'observer'|'observation'|'travel'|'sentry';state:'open'|'locked'|'ready'|'done'};
export type ExplorationState={x:number;z:number;face:number;collected:number;mainComplete:boolean;keeperQuest:KeeperQuest;mechanicQuest:MechanicQuest;stationActive:boolean;puzzleMask?:number;trialActive?:boolean;trialNext?:number;trialCompleted?:boolean;trialStatus?:'idle'|'running'|'failed'|'won';observationQuest?:ObservationQuest;observationMask?:number;enemyMarkers:readonly EnemyMarker[]};
// Sample the real irregular island boundary once, rather than inventing a
// map silhouette. The fixed scale matches world X/Z marker positions.
export const coastPath=Array.from({length:128},(_,i)=>{
  const a=i/128*Math.PI*2;let lo=42,hi=55;
  for(let n=0;n<16;n++){const m=(lo+hi)/2;if(radius(Math.sin(a)*m,Math.cos(a)*m)<50.2)lo=m;else hi=m;}
  return `${i?'L':'M'}${mapX(Math.sin(a)*lo).toFixed(2)},${mapY(Math.cos(a)*lo).toFixed(2)}`;
}).join(' ')+'Z';
// The satellite coastline is sampled from its actual dry height field,
// not from the larger air-movement corridor or an invented decoration.
export const satelliteCoastPath=Array.from({length:64},(_,i)=>{
  const a=i/64*Math.PI*2,c=oceanIslet;let lo=0,hi=1.15;
  for(let n=0;n<16;n++){const q=(lo+hi)/2;if(height(c.x+Math.cos(a)*c.rx*q,c.z+Math.sin(a)*c.rz*q)>0)lo=q;else hi=q;}
  return `${i?'L':'M'}${mapX(c.x+Math.cos(a)*c.rx*lo).toFixed(2)},${mapY(c.z+Math.sin(a)*c.rz*lo).toFixed(2)}`;
}).join(' ')+'Z';
// The first genuinely separate travel destination has its own real
// coastline, not an icon in empty sea. The old map scale stays fixed.
export const travelCoastPath=Array.from({length:64},(_,i)=>{
 const a=i/64*Math.PI*2,c=travelIslet;let lo=0,hi=1.13;
 for(let n=0;n<16;n++){const q=(lo+hi)/2;if(height(c.x+Math.cos(a)*c.rx*q,c.z+Math.sin(a)*c.rz*q)>0)lo=q;else hi=q;}
 return `${i?'L':'M'}${mapX(c.x+Math.cos(a)*c.rx*lo).toFixed(2)},${mapY(c.z+Math.sin(a)*c.rz*lo).toFixed(2)}`;
}).join(' ')+'Z';
export const mainTrailPath=Array.from({length:91},(_,i)=>{const z=i-45;return `${i?'L':'M'}${mapX(pathX(z)).toFixed(2)},${mapY(z)}`;}).join(' ');
export const windTrailPath=windTrail.map(([x,z],i)=>`${i?'L':'M'}${mapX(x)},${mapY(z)}`).join(' ');
export const trialPath=[traversalTrial,...trialCheckpoints].map((p,i)=>`${i?'L':'M'}${mapX(p.x)},${mapY(p.z)}`).join(' ');
export const mapLandmarks={
  trees:[...trees.map(([x,z])=>({x,z})),...satelliteTrees.map(({x,z})=>({x,z}))],houses:houses.map(([x,z])=>({x,z})),mills:mills.map(([x,z])=>({x,z})),
  platforms:platforms.map(({x,z,r})=>({x,z,r})),restNook,hubPlaza,satelliteLift,windPuzzle,traversalTrial,
};
// Public earlier crystals (visible on the original minimap) and current
// visible sky islet may be shown. Grotto and future unclassified secrets
// cannot be located from the enlarged map until actually collected.
export function crystalPublic(index:number,puzzleMask=0,travelUnlocked=false){
  const p=crystalPositions[index];
  if(p===puzzleReward)return puzzleMask===3;
  if(p===travelCrystal)return travelUnlocked;
  return !!p&&p!==mossGrotto&&(index<18||p===satelliteCrystal||(p.x===skyIslet.x&&p.z===skyIslet.z&&Math.abs(p.y-skyIslet.y-1.08)<1e-6));
}
const questMarkerState=(stage:KeeperQuest|MechanicQuest|ObservationQuest):MapMarker['state']=>stage==='complete'?'done':stage==='return'?'ready':stage==='seeking'?'open':'locked';
export function explorationMarkers(s:ExplorationState,filters:MapFilters):MapMarker[]{
  const out:MapMarker[]=[];
  const add=(m:MapMarker)=>{if(filters[m.category])out.push(m);};
  for(let i=0;i<crystalPositions.length;i++){
    const p=crystalPositions[i],done=(s.collected&(1<<i))!==0,main=MAIN_CRYSTALS.some(id=>id===i);
    if(!main&&!done&&!crystalPublic(i,s.puzzleMask,s.mainComplete))continue;
    add({id:'crystal-'+i,x:p.x,z:p.z,category:main?'objectives':'crystals',kind:'crystal',state:done?'done':'open'});
  }
  add({id:'shrine',x:MAIN_SHRINE.x,z:MAIN_SHRINE.z,category:'objectives',kind:'shrine',state:s.mainComplete?'done':mainReady(s.collected)?'ready':'locked'});
  add({id:'keeper',x:KEEPER.x,z:KEEPER.z,category:'npc',kind:'keeper',state:questMarkerState(s.keeperQuest)});
  add({id:'mechanic',x:MECHANIC.x,z:MECHANIC.z,category:'npc',kind:'mechanic',state:questMarkerState(s.mechanicQuest)});
  add({id:'observer',x:LEIA.x,z:LEIA.z,category:'npc',kind:'observer',state:questMarkerState(s.observationQuest??'offered')});
  if(s.observationQuest==='seeking'||s.observationQuest==='return'){
    for(const [i,p] of observationPosts.entries())add({id:'observation-'+i,x:p.x,z:p.z,category:'objectives',kind:'observation',state:(s.observationMask??0)&(1<<i)?'done':'ready'});
  }
  add({id:'station',x:windStation.x,z:windStation.z,category:'objectives',kind:'station',state:s.stationActive?'done':s.mechanicQuest==='seeking'?'ready':'locked'});
  for(const [i,p] of puzzleMechanisms.entries())add({id:'puzzle-'+i,x:p.x,z:p.z,category:'crystals',kind:'puzzle',state:(s.puzzleMask??0)&(1<<i)?'done':'open'});
  add({id:'hub-travel',x:hubTravelGate.x,z:hubTravelGate.z,category:'objectives',kind:'travel',state:s.mainComplete?'ready':'locked'});
  if(s.mainComplete)add({id:'islet-travel',x:isletTravelGate.x,z:isletTravelGate.z,category:'objectives',kind:'travel',state:'ready'});
  add({id:'trial-start',x:traversalTrial.x,z:traversalTrial.z,category:'objectives',kind:'trial',state:s.trialCompleted?'done':'open'});
  const next=s.trialActive?trialCheckpoints[s.trialNext??-1]:undefined;
  if(next)add({id:'trial-next',x:next.x,z:next.z,category:'objectives',kind:'trial',state:'ready'});
  for(const e of s.enemyMarkers)add({id:'spirit-'+e.id,x:e.x,z:e.z,category:'spirits',kind:e.kind==='sentry'?'sentry':'spirit',state:'open'});
  return out;
}
