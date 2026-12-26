import {WORLD_MAP,type TravelZone} from './world-regions';
import {frameMapRegion} from './map-view';

// Optional session-only breadcrumbs. Do not write to the quest/save ledger,
// expose undiscovered objectives, or influence the game simulation.
export const TRAIL_MAX_POINTS=240,TRAIL_STEP=1.6;
const MAX_FRAME_GAP=4.5;
export type TrailLocation={x:number;z:number;travelZone:TravelZone;routeEpoch:number};
export type TrailPoint={x:number;z:number;segment:number};
export type TrailSnapshot={recording:boolean;visible:boolean;points:readonly TrailPoint[]};
const withinMap=({x,z}:TrailLocation)=>Number.isFinite(x+z)&&x>=WORLD_MAP.minX&&x<=WORLD_MAP.minX+WORLD_MAP.extent&&z>=WORLD_MAP.minZ&&z<=WORLD_MAP.minZ+WORLD_MAP.extent;
const distance=(a:{x:number;z:number},b:{x:number;z:number})=>Math.hypot(a.x-b.x,a.z-b.z);
export class RouteTrail {
  private recording=false;
  private visible=true;
  private points:TrailPoint[]=[];
  private lastObserved:TrailLocation|undefined;
  private segment=0;
  snapshot():TrailSnapshot{return {recording:this.recording,visible:this.visible,points:this.points.slice()};}
  // Starting or resuming never reconnects a previously paused path.
  toggleRecording(at:TrailLocation){
    if(this.recording){this.sample(at,true);this.recording=false;this.lastObserved=undefined;return;}
    this.recording=true;this.visible=true;this.lastObserved=undefined;this.sample(at,true);
  }
  toggleVisibility(){this.visible=!this.visible;}
  clear(){this.recording=false;this.visible=true;this.points=[];this.lastObserved=undefined;this.segment=0;}
  sample(at:TrailLocation,includeEnd=false){
    if(!this.recording)return;
    if(!withinMap(at)){this.lastObserved=undefined;return;}
    const before=this.lastObserved,last=this.points[this.points.length-1];
    // Epoch changes identify even very short relocations (portal, fall,
    // return or defeat). A large frame gap is an additional safety break.
    const cut=!before||before.travelZone!==at.travelZone||before.routeEpoch!==at.routeEpoch||distance(before,at)>MAX_FRAME_GAP;
    const d=last?distance(last,at):Infinity;
    if(cut)this.segment++;
    if(cut||!last||d>=TRAIL_STEP||(includeEnd&&d>=.12)){
      this.points.push({x:at.x,z:at.z,segment:this.segment});
      if(this.points.length>TRAIL_MAX_POINTS)this.points.shift();
    }
    this.lastObserved={x:at.x,z:at.z,travelZone:at.travelZone,routeEpoch:at.routeEpoch};
  }
}
// Start a new SVG subpath rather than drawing a teleport/fall shortcut.
// This projects only explicitly sampled coordinates into the map envelope.
export function routeTrailPath(points:readonly TrailPoint[]){
  let previous:number|undefined;
  return points.map(p=>{const op=previous===p.segment?'L':'M';previous=p.segment;return `${op}${(p.x-WORLD_MAP.minX).toFixed(2)},${(p.z-WORLD_MAP.minZ).toFixed(2)}`;}).join(' ');
}

// Review only the retained samples, never extrapolate a route or connect
// a discontinuity. Length is a planar estimate, not total 3D travel.
export function routeTrailReview(points:readonly TrailPoint[]){
  let distance=0,minX=Infinity,maxX=-Infinity,minZ=Infinity,maxZ=-Infinity,previous:TrailPoint|undefined,segments=0,count=0;
  for(const point of points){
    if(!Number.isFinite(point.x+point.z)||point.x<WORLD_MAP.minX||point.x>WORLD_MAP.minX+WORLD_MAP.extent||point.z<WORLD_MAP.minZ||point.z>WORLD_MAP.minZ+WORLD_MAP.extent){previous=undefined;continue;}
    if(previous&&previous.segment===point.segment)distance+=Math.hypot(point.x-previous.x,point.z-previous.z);
    else segments++;
    previous=point;count++;
    minX=Math.min(minX,point.x);maxX=Math.max(maxX,point.x);minZ=Math.min(minZ,point.z);maxZ=Math.max(maxZ,point.z);
  }
  if(!count)return null;
  // Make even a single retained point or perfectly straight trail a
  // useful fitted detail view, with the same world-envelope constraints.
  const padX=Math.max(0,(3-(maxX-minX))/2),padZ=Math.max(0,(3-(maxZ-minZ))/2);
  return {distance,segments,view:frameMapRegion(minX-padX-WORLD_MAP.minX,minZ-padZ-WORLD_MAP.minZ,maxX+padX-WORLD_MAP.minX,maxZ+padZ-WORLD_MAP.minZ)};
}

// A clear request is deliberately read-only. Distinguish an empty inactive
// trail from active recording, including a start outside the map envelope.
export function routeTrailClearSummary(trail:TrailSnapshot){
  if(!trail.points.length&&!trail.recording)return null;
  const count=trail.points.length;
  return count?'Удалить записанный след? Точек: '+count+'. '+(trail.recording?'Запись остановится. ':'')+'Метки и прогресс сохранятся.':'Остановить запись следа? Метки и прогресс сохранятся.';
}
