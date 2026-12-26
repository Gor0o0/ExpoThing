import {height,wayfarerShelter} from './island';
import type {TravelZone} from './travel';

// Both sites are already-authored, walkable sheltered spaces. The Miro
// pavilion is intentionally not used: its quest interaction stays primary.
// The western approach still serves the tea-house, but the porch itself
// is just inside a spirit's 12 m pursuit radius. The whole rest disk now
// stays outside that radius; a player can actually wait out recent combat.
export const REST_SITES=[
  {id:'tea-porch',name:'Чайная',x:1.2,z:25.1,r:1.05},
  {id:'wayfarer-shelter',name:'Приют путника',x:wayfarerShelter.x,z:wayfarerShelter.z+1.30,r:1.0},
] as const;
export function restSiteNearby(zone:TravelZone,x:number,y:number,z:number){
  if(zone!=='mainland'||!Number.isFinite(x+y+z))return -1;
  for(const [i,s] of REST_SITES.entries()){
    if(Math.hypot(x-s.x,z-s.z)>s.r)continue;
    const ground=height(x,z);
    if(ground>.75&&Math.abs(y-ground)<=.18)return i;
  }
  return -1;
}
