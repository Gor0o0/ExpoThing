import {AMBER_CAMP,AMBER_SATCHEL,validateAmberQuest,type AmberQuest} from './amber-camp';
import {TERRACE_WIND_ROUTES} from './terrace-wind';
import {EAST_LANTERNS,validateEastLanterns,type EastLanternProgress} from './east-lanterns';
import {ISLET_VANES,vaneAligned,vaneHeading} from './islet-vanes';
import { WIND_CACHE_START,WIND_CACHE_RING,type WindCacheProgress } from './wind-cache';
import { NORTH_SENTRY,NORTH_TRIAL,type NorthQuest } from './northern-watch';
import { COMBAT_TRIAL } from './combat-trial';
import { radius, pathX, crystalPositions, platforms, houses, mills, trees, restNook, windStation, windTrail, mossGrotto, skyIslet, hubPlaza, satelliteCrystal, satelliteLift, satelliteTrees, height, windPuzzle, puzzleMechanisms, puzzleReward, traversalTrial, trialCheckpoints, observationPosts, travelCrystal, hubTravelGate, isletTravelGate } from './island';
import { MAIN_CRYSTALS, MAIN_SHRINE, mainReady } from './objective';
import { KEEPER, type KeeperQuest } from './quest';
import { MECHANIC, type MechanicQuest } from './mechanic';
import { LEIA, type ObservationQuest } from './observation';
import type { EnemyMarker } from './minimap';

import {WORLD_MAP,WORLD_REGIONS,type WorldRegion} from './world-regions';
export const MAP_CENTER=-WORLD_MAP.minX; // legacy X offset
export const mapX=(x:number)=>x-WORLD_MAP.minX;
export const mapY=(z:number)=>z-WORLD_MAP.minZ;
export type MapFilter='objectives'|'npc'|'crystals'|'spirits';
export const MAP_FILTERS:readonly {id:MapFilter;label:string}[]=[{id:'objectives',label:'Цели'},{id:'npc',label:'NPC'},{id:'crystals',label:'Кристаллы'},{id:'spirits',label:'Духи'}];
export type MapFilters=Record<MapFilter,boolean>;
export const defaultMapFilters=():MapFilters=>({objectives:true,npc:true,crystals:true,spirits:true});
export type MapMarker={id:string;x:number;z:number;category:MapFilter;kind:'crystal'|'shrine'|'keeper'|'mechanic'|'station'|'spirit'|'puzzle'|'trial'|'observer'|'observation'|'travel'|'sentry'|'combat-trial'|'wind-cache'|'wind-cache-target'|'islet-vane'|'east-lantern'|'terrace-wind'|'amber-camp'|'amber-satchel';heading?:number;state:'open'|'locked'|'ready'|'done'};
export type ExplorationState={x:number;z:number;face:number;collected:number;mainComplete:boolean;keeperQuest:KeeperQuest;mechanicQuest:MechanicQuest;stationActive:boolean;puzzleMask?:number;combatTrialCompleted?:boolean;combatTrialActive?:boolean;trialActive?:boolean;trialNext?:number;trialCompleted?:boolean;trialStatus?:'idle'|'running'|'failed'|'won';observationQuest?:ObservationQuest;observationMask?:number;northQuest?:NorthQuest;northMask?:number;isletVanes?:number;eastLanterns?:EastLanternProgress;amberQuest?:AmberQuest;windCacheProgress?:WindCacheProgress;windCacheActive?:boolean;enemyMarkers:readonly EnemyMarker[]};
// Each outline is generated from the same world data as movement. A new
// region adds its shape once, not a bespoke path in both map components.
type MapSection={x:number;low:number;high:number};
function sectionRows(region:WorldRegion):MapSection[]{
  if(region.coast.kind!=='sections')return [];
  const {minX,maxX,minZ,maxZ}=region.coast.sample;
  return Array.from({length:Math.round((maxX-minX)/.25)+1},(_,i)=>minX+i*.25).flatMap(x=>{
    let low=Infinity,high=-Infinity;
    for(let z=minZ;z<=maxZ;z+=.10)if(region.contains(x,z)&&height(x,z)>0){low=Math.min(low,z);high=Math.max(high,z);}
    return low<=high?[{x,low,high}]:[];
  });
}
function coastFor(region:WorldRegion,sections:MapSection[]){
  const c=region.coast;
  if(c.kind==='radial')return Array.from({length:128},(_,i)=>{
    const a=i/128*Math.PI*2;let lo=42,hi=55;
    for(let n=0;n<16;n++){const m=(lo+hi)/2;if(radius(Math.sin(a)*m,Math.cos(a)*m)<50.2)lo=m;else hi=m;}
    return `${i?'L':'M'}${mapX(Math.sin(a)*lo).toFixed(2)},${mapY(Math.cos(a)*lo).toFixed(2)}`;
  }).join(' ')+'Z';
  if(c.kind==='ellipse')return Array.from({length:64},(_,i)=>{
    const a=i/64*Math.PI*2;let lo=0,hi=c.outer;
    for(let n=0;n<16;n++){const q=(lo+hi)/2;if(height(c.center.x+Math.cos(a)*c.rx*q,c.center.z+Math.sin(a)*c.rz*q)>0)lo=q;else hi=q;}
    return `${i?'L':'M'}${mapX(c.center.x+Math.cos(a)*c.rx*lo).toFixed(2)},${mapY(c.center.z+Math.sin(a)*c.rz*lo).toFixed(2)}`;
  }).join(' ')+'Z';
  const edge=(p:MapSection,upper:boolean)=>mapX(p.x).toFixed(2)+','+mapY(upper?p.low:p.high).toFixed(2);
  return [...sections.map(p=>edge(p,true)),...sections.slice().reverse().map(p=>edge(p,false))].map((p,i)=>(i?'L':'M')+p).join(' ')+'Z';
}
export const regionMapGeometry=WORLD_REGIONS.map((region:WorldRegion)=>{
  const sections=sectionRows(region),coast=coastFor(region,sections);
  const trail=(region.trails??[]).map(points=>points.map(([x,z],i)=>(i?'L':'M')+mapX(x)+','+mapY(z)).join(' ')).join(' ');
  return {region,sections,coast,trail};
});
const mapGeometry=(id:string)=>regionMapGeometry.find(p=>p.region.id===id)!;
// Compatibility aliases for existing minimap and tests.
export const coastPath=mapGeometry('wind-island').coast;
export const satelliteCoastPath=mapGeometry('east-islet').coast;
export const travelCoastPath=mapGeometry('south-islet').coast;
export const eastRangeMapSections=mapGeometry('east-range').sections;
export const eastRangeCoastPath=mapGeometry('east-range').coast;
export const eastRangeTrailPath=mapGeometry('east-range').trail;
export const northTerraceCoastPath=mapGeometry('north-terraces').coast;
export const northTerraceTrailPath=mapGeometry('north-terraces').trail;
export const westValleyCoastPath=mapGeometry('west-valley').coast;
export const westValleyTrailPath=mapGeometry('west-valley').trail;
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
  const north=s.observationQuest==='complete'?s.northQuest:undefined,northMask=s.northMask??0;
  add({id:'observer',x:LEIA.x,z:LEIA.z,category:'npc',kind:'observer',state:north==='offered'||north==='return'?'ready':north==='seeking'?'open':questMarkerState(s.observationQuest??'offered')});
  if(s.observationQuest==='seeking'||s.observationQuest==='return'){
    for(const [i,p] of observationPosts.entries())add({id:'observation-'+i,x:p.x,z:p.z,category:'objectives',kind:'observation',state:(s.observationMask??0)&(1<<i)?'done':'ready'});
  }
  add({id:'station',x:windStation.x,z:windStation.z,category:'objectives',kind:'station',state:s.stationActive?'done':s.mechanicQuest==='seeking'?'ready':'locked'});
  for(const [i,p] of puzzleMechanisms.entries())add({id:'puzzle-'+i,x:p.x,z:p.z,category:'crystals',kind:'puzzle',state:(s.puzzleMask??0)&(1<<i)?'done':'open'});
  add({id:'hub-travel',x:hubTravelGate.x,z:hubTravelGate.z,category:'objectives',kind:'travel',state:s.mainComplete?'ready':'locked'});
  if(s.mainComplete)add({id:'islet-travel',x:isletTravelGate.x,z:isletTravelGate.z,category:'objectives',kind:'travel',state:'ready'});
  if(s.mainComplete)for(const [i,p] of ISLET_VANES.entries())add({id:'islet-vane-'+i,x:p.x,z:p.z,category:'objectives',kind:'islet-vane',heading:vaneHeading(s.isletVanes??0,i),state:vaneAligned(s.isletVanes??0,i)?'done':'open'});
  add({id:'combat-trial-start',x:COMBAT_TRIAL.startX,z:COMBAT_TRIAL.startZ,category:'objectives',kind:'combat-trial',state:s.combatTrialActive||north==='seeking'&&!(northMask&NORTH_TRIAL)?'ready':s.combatTrialCompleted?'done':'open'});
  if(s.windCacheProgress&&s.windCacheProgress!=='hidden'){
    add({id:'wind-cache-start',x:WIND_CACHE_START.x,z:WIND_CACHE_START.z,category:'objectives',kind:'wind-cache',state:s.windCacheProgress==='complete'?'done':s.windCacheActive?'ready':'open'});
    if(s.windCacheActive&&s.windCacheProgress!=='complete')add({id:'wind-cache-target',x:WIND_CACHE_RING.x,z:WIND_CACHE_RING.z,category:'objectives',kind:'wind-cache-target',state:'ready'});
  }
  const amber=validateAmberQuest(s.amberQuest);
  if(amber!=='hidden')add({id:'amber-camp',x:AMBER_CAMP.x,z:AMBER_CAMP.z,category:'npc',kind:'amber-camp',state:amber==='complete'?'done':amber==='seeking'?'open':amber==='return'?'ready':'locked'});
  if(amber==='seeking')add({id:'amber-satchel',x:AMBER_SATCHEL.x,z:AMBER_SATCHEL.z,category:'objectives',kind:'amber-satchel',state:'ready'});
  const lanterns=validateEastLanterns(s.eastLanterns);
  for(const [i,p] of EAST_LANTERNS.entries())if(lanterns.seen&(1<<i))add({id:'east-lantern-'+i,x:p.x,z:p.z,category:'objectives',kind:'east-lantern',state:lanterns.lit&(1<<i)?'done':'ready'});
  for(const p of TERRACE_WIND_ROUTES)add({id:p.id,x:p.x,z:p.z,category:'objectives',kind:'terrace-wind',state:'ready'});
  add({id:'trial-start',x:traversalTrial.x,z:traversalTrial.z,category:'objectives',kind:'trial',state:s.trialCompleted?'done':'open'});
  const next=s.trialActive?trialCheckpoints[s.trialNext??-1]:undefined;
  if(next)add({id:'trial-next',x:next.x,z:next.z,category:'objectives',kind:'trial',state:'ready'});
  for(const e of s.enemyMarkers)add({id:'spirit-'+e.id,x:e.x,z:e.z,category:'spirits',kind:e.kind==='sentry'?'sentry':'spirit',state:e.kind==='sentry'&&north==='seeking'&&!(northMask&NORTH_SENTRY)?'ready':'open'});
  return out;
}
