import {REST_SITES} from './rest-sites';

// Only the two public, existing rest interaction centres. They are
// intentionally outside the quest/activity marker lists: the player can
// choose to find one but no quest, progress counter or secret is exposed.
export const REST_WAYPOINTS=REST_SITES.map(site=>({
  id:'rest-'+site.id,label:site.name,x:site.x,z:site.z,r:site.r,zone:'mainland' as const,
}));
export const restWaypointForId=(id:unknown)=>typeof id==='string'?REST_WAYPOINTS.find(point=>point.id===id):undefined;
