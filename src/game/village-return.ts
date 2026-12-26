import {hubPlaza,height} from './island';
import type {PartyBlocked} from './party';
import type {TravelZone} from './travel';
export type VillageReturnBlock='pause'|'zone'|'dead'|'combat'|'movement'|'challenge'|'near'|'destination'|null;
export type VillageReturnState={paused:boolean;zone:TravelZone;hp:number;blocked:PartyBlocked;grounded:boolean;challenge:boolean;x:number;z:number};
export function villageReturnGuard(s:VillageReturnState):VillageReturnBlock{
  if(!s.paused)return 'pause';
  if(s.hp<=0||!Number.isFinite(s.hp))return 'dead';
  if(s.zone!=='mainland')return 'zone';
  if(s.challenge)return 'challenge';
  if(s.blocked==='combat')return 'combat';
  if(s.blocked||!s.grounded||!Number.isFinite(s.x+s.z))return 'movement';
  if(Math.hypot(s.x-hubPlaza.x,s.z-hubPlaza.z)<=hubPlaza.r+.6)return 'near';
  return null;
}
export type VillageArrival={x:number;y:number;z:number};
// A short deterministic sequence of genuinely authored plaza positions.
// A candidate can be temporarily refused if occupied, unsafe or carrying loot.
export function villageArrival(safe:(p:VillageArrival)=>boolean):VillageArrival|null{
  for(const [dx,dz] of [[0,0],[1.2,0],[-1.2,0],[0,1.2],[0,-1.2],[1,1],[-1,1],[1,-1],[-1,-1]]){
    const x=hubPlaza.x+dx,z=hubPlaza.z+dz,p={x,z,y:height(x,z)};
    if(safe(p))return p;
  }
  return null;
}
export const villageReturnLabel=(block:VillageReturnBlock)=>{
  switch(block){
    case 'zone':return 'Через врата';
    case 'near':return 'Уже здесь';
    case 'combat':return 'Вне боя';
    case 'challenge':return 'После испытания';
    case 'destination':return 'Площадь занята';
    default:return block?'На земле':'Вернуться в деревню';
  }
};
