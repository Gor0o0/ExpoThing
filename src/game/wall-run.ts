import { windRuin as wall } from './island';
export const WALL_SPEED=6.9,WALL_DRAIN=23,WALL_RADIUS=.32;
export const WALL_DROP=.45,WALL_JUMP_VY=10.4,WALL_JUMP_PUSH=.14,WALL_JUMP_PUSH_SPEED=5.8;
// South face: the player may steer parallel or diagonally toward it, never
// climb solely by holding forward. Away input releases immediately.
export function wallTangent(angle:number,len:number){
  if(len<=.25||Math.cos(angle)>.23||Math.abs(Math.sin(angle))<.38)return 0;
  return Math.sin(angle)>0?1:-1;
}
export const wallFaceZ=wall.maxZ+WALL_RADIUS;
export function wallContact(x:number,y:number,z:number){
  return x>=wall.minX+WALL_RADIUS&&x<=wall.maxX-WALL_RADIUS&&z>=wallFaceZ-.065&&z<=wallFaceZ+.075&&y>=wall.baseY-.08&&y<wall.topY+.10;
}
export function wallTop(x:number,z:number,y:number){
  return y>=wall.topY-.065&&x>=wall.minX&&x<=wall.maxX&&z>=wall.minZ&&z<=wall.maxZ;
}
// Axis-aligned continuous collision for the actual rectangular ruin. Existing
// movement sweeps use <=.17 increments, so each leading face is crossed once.
export function wallCollision(oldX:number,oldZ:number,x:number,z:number,y:number):[number,number]{
  if(y>=wall.topY-.065||y+1.5<=wall.baseY)return [x,z];
  const loX=wall.minX-WALL_RADIUS,hiX=wall.maxX+WALL_RADIUS,loZ=wall.minZ-WALL_RADIUS,hiZ=wall.maxZ+WALL_RADIUS;
  if(x<=loX||x>=hiX||z<=loZ||z>=hiZ)return [x,z];
  if(oldZ>=hiZ)return [x,hiZ];if(oldZ<=loZ)return [x,loZ];
  if(oldX>=hiX)return [hiX,z];if(oldX<=loX)return [loX,z];
  const edges=[x-loX,hiX-x,z-loZ,hiZ-z],edge=edges.indexOf(Math.min(...edges));
  return edge===0?[loX,z]:edge===1?[hiX,z]:edge===2?[x,loZ]:[x,hiZ];
}

// A world-space slab intersection also prevents ground spirits from
// chasing or being knocked through the newly authored solid ruin.
export function wallBlockFraction(x:number,z:number,tx:number,tz:number,r=.405){
  const loX=wall.minX-r,hiX=wall.maxX+r,loZ=wall.minZ-r,hiZ=wall.maxZ+r;
  if(x>loX&&x<hiX&&z>loZ&&z<hiZ)return tx<=loX||tx>=hiX||tz<=loZ||tz>=hiZ?1:0;
  let enter=0,exit=1;
  for(const [a,b,lo,hi] of [[x,tx,loX,hiX],[z,tz,loZ,hiZ]]){
    const d=b-a;
    if(Math.abs(d)<1e-9){if(a<=lo||a>=hi)return 1;continue;}
    const t0=(lo-a)/d,t1=(hi-a)/d;
    enter=Math.max(enter,Math.min(t0,t1));exit=Math.min(exit,Math.max(t0,t1));
    if(enter>=exit)return 1;
  }
  return exit>0&&enter<1?Math.max(0,enter-1e-7):1;
}
