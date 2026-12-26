import { height, obstacles, platforms, stationPost, stationRotorPivot, platformBodyDepth, platformBodyRadius } from './island';
import { wallBlockFraction } from './wall-run';

// The rotor's actual wheel is an XY disc at this pivot. A charged wind
// pulse strikes its front/lower blades, not the interaction trigger or the
// invisible current volume. All distances refer to the committed impact.
export function chargedWindHitsStation(x:number,y:number,z:number,angle:number){
  if(![x,y,z,angle].every(Number.isFinite)||Math.abs(y-height(x,z))>.55)return false;
  const [tx,py,tz]=stationRotorPivot,ty=py-.78;
  const dx=tx-x,dz=tz-z,range=Math.hypot(dx,dz),sa=Math.sin(angle),ca=Math.cos(angle);
  const forward=dx*sa+dz*ca,side=Math.abs(dx*ca-dz*sa);
  // Wind arrives from the open front, with a visibly directed charged arc.
  if(z<tz+.18||forward<.45||forward>5.7||side>1.0||forward<range*.84||Math.abs(ty-(y+1.5))>1.75)return false;
  if(wallBlockFraction(x,z,tx,tz,0)<1)return false;
  // Segment through actual obstruction geometry, including the ridge and
  // any solid prop. The stand behind the rotor is the target itself.
  const n=Math.ceil(range/.13),fromY=y+1.45;
  for(let i=1;i<n;i++){
    const t=i/n,sx=x+dx*t,sz=z+dz*t,sy=fromY+(ty-fromY)*t;
    if(height(sx,sz)+.12>sy)return false;
    if(obstacles.some(p=>p!==stationPost&&Math.hypot(sx-p[0],sz-p[1])<p[2]+.025))return false;
    if(platforms.some(p=>Math.hypot(sx-p.x,sz-p.z)<platformBodyRadius(p,sy)+.035&&sy>p.y-platformBodyDepth(p)&&sy<p.y+.12))return false;
  }
  return true;
}
