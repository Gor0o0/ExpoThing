import {height,travelIsletBounds,travelIsletDry} from './island';
import {travelBounds,type TravelZone} from './travel';
import {mapViewBox,type MapView} from './map-view';
import {WORLD_MAP} from './world-regions';

export const CUSTOM_WAYPOINT_ID='custom-point';
export const CUSTOM_WAYPOINT_LABEL='Моя точка';
export type CustomWaypoint={x:number;z:number;zone:TravelZone};
// This is a direction marker, never a teleport or generated route.
// Only visible, existing dry terrain; no secret/collectible query.
export function customWaypointAt(x:number,z:number,mainComplete:boolean):CustomWaypoint|null{
  if(!Number.isFinite(x+z))return null;
  x=Math.round(x*10)/10;z=Math.round(z*10)/10;
  if(travelIsletBounds(x,z))return mainComplete&&travelIsletDry(x,z)?{x,z,zone:'islet'}:null;
  return travelBounds('mainland',x,z)&&height(x,z)>.75?{x,z,zone:'mainland'}:null;
}
export function customWaypointFromMap(view:MapView,u:number,v:number,mainComplete:boolean){
  if(!Number.isFinite(u+v)||u<0||u>1||v<0||v>1)return null;
  const box=mapViewBox(view);
  return customWaypointAt(box.x+box.span*u+WORLD_MAP.minX,box.y+box.span*v+WORLD_MAP.minZ,mainComplete);
}
