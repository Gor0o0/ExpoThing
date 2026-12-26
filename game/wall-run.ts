import { windRuin as wall, cottagePlots, cottageSizes, cottageBlocker, platforms, hubInn, travelHamlet, height } from './island';
export const WALL_SPEED=6.9,WALL_DRAIN=23,WALL_RADIUS=.32;
export const WALL_DROP=.45,WALL_JUMP_VY=10.4,WALL_JUMP_PUSH=.14,WALL_JUMP_PUSH_SPEED=5.8;
// Angles relative to the outward normal. Explicit sideways input takes
// priority; holding toward selects a horizontal fallback, away releases.
export function wallTangent(angle:number,len:number,fallback=0){
  if(len<=.25||Math.cos(angle)>.23)return 0;
  if(Math.abs(Math.sin(angle))>=.38)return Math.sin(angle)>0?1:-1;
  return Math.cos(angle)<-.8?fallback:0;
}
export const wallFaceZ=wall.maxZ+WALL_RADIUS;
export type WallContact={id:string;normal:number;gap:number;fallback:number;positiveRoom:number;negativeRoom:number};
// The authored rectangle has four finite faces; do not extend the wall
// through corners. Radius clearance is identical to wallCollision.
const faces=[
  {id:'ruin-south',normal:0,axis:'z',edge:wall.maxZ+WALL_RADIUS,sign:1,lo:wall.minX+WALL_RADIUS,hi:wall.maxX-WALL_RADIUS},
  {id:'ruin-north',normal:Math.PI,axis:'z',edge:wall.minZ-WALL_RADIUS,sign:-1,lo:wall.minX+WALL_RADIUS,hi:wall.maxX-WALL_RADIUS},
  {id:'ruin-east',normal:Math.PI/2,axis:'x',edge:wall.maxX+WALL_RADIUS,sign:1,lo:wall.minZ+WALL_RADIUS,hi:wall.maxZ-WALL_RADIUS},
  {id:'ruin-west',normal:-Math.PI/2,axis:'x',edge:wall.minX-WALL_RADIUS,sign:-1,lo:wall.minZ+WALL_RADIUS,hi:wall.maxZ-WALL_RADIUS},
] as const;
const contactMargin=.075,innerMargin=.065;
// Rectangular inhabited buildings use approximate circle colliders for
// ordinary movement. Parkour instead follows their actual vertical wall
// planes and stops short of corners/roof. The inward capture margin spans
// the existing scalloped collision edge (max .24m under the facade); the
// alignment sweep then places the actor at the real wall radius.
type HousingFace={id:string;normal:number;axis:'x'|'z';edge:number;sign:1|-1;lo:number;hi:number;base:number;top:number};
function housingFaces(id:string,p:{x:number;z:number;rx:number;rz:number},base:number,top:number):HousingFace[]{
  const pad=WALL_RADIUS+.10,loX=p.x-p.rx+pad,hiX=p.x+p.rx-pad,loZ=p.z-p.rz+pad,hiZ=p.z+p.rz-pad;
  return [
    {id:id+'-south',normal:0,axis:'z',edge:p.z+p.rz+WALL_RADIUS,sign:1,lo:loX,hi:hiX,base,top},
    {id:id+'-north',normal:Math.PI,axis:'z',edge:p.z-p.rz-WALL_RADIUS,sign:-1,lo:loX,hi:hiX,base,top},
    {id:id+'-east',normal:Math.PI/2,axis:'x',edge:p.x+p.rx+WALL_RADIUS,sign:1,lo:loZ,hi:hiZ,base,top},
    {id:id+'-west',normal:-Math.PI/2,axis:'x',edge:p.x-p.rx-WALL_RADIUS,sign:-1,lo:loZ,hi:hiZ,base,top},
  ];
}
const innFloor=height(hubInn.x-hubInn.rx,hubInn.z)+.09;
const residentialFaces=[...housingFaces('tea-house',hubInn,innFloor,innFloor+3.68),...travelHamlet.flatMap((p,i)=>{
  const floor=Math.max(...[-1,1].flatMap(a=>[-1,1].map(b=>height(p.x+a*p.rx,p.z+b*p.rz))))+.035;
  return housingFaces('coastal-house-'+i,p,floor,floor+p.height);
})];

// Genuine cottages have a nearly vertical 12-sided plaster wall with
// authored radius. The blocker is a slightly smaller circle.
// Align the
// runner to the actual polygon at each azimuth + the actor radius.
function cottageRunRadius(normal:number,elevation:number,radius:number,low:number){
  const bearing=Math.PI/2-normal,sector=Math.PI/6;
  const local=((bearing%sector)+sector)%sector-sector/2;
  const lower=.06*Math.max(0,Math.min(1,(.55-elevation)/(.55-low)));
  return (radius+lower)*Math.cos(sector/2)/Math.cos(local)+WALL_RADIUS;
}
function curvedContact(id:string,x:number,z:number,cx:number,cz:number,r:number,minimum:number):WallContact|null{
  const dx=x-cx,dz=z-cz,dist=Math.hypot(dx,dz);
  if(dist<minimum-innerMargin||dist>r+contactMargin||dist<1e-5)return null;
  return {id,normal:Math.atan2(dx,dz),gap:dist-r,fallback:1,positiveRoom:Infinity,negativeRoom:Infinity};
}
export function wallContact(x:number,y:number,z:number,only?:string):WallContact|null{
  if(y>=wall.baseY-.08&&y<wall.topY-.065)for(const f of faces){
    if(only&&only!==f.id)continue;
    const t=f.axis==='z'?x:z,n=f.axis==='z'?z:x,gap=(n-f.edge)*f.sign;
    if(t<f.lo||t>f.hi||gap<-innerMargin||gap>contactMargin)continue;
    const positive=f.normal===0||f.normal===-Math.PI/2;
    const remaining=positive?f.hi-t:t-f.lo;
    return {id:f.id,normal:f.normal,gap,fallback:remaining<Math.min(.68,(f.hi-f.lo)/2)?-1:1,positiveRoom:remaining,negativeRoom:(f.hi-f.lo)-remaining};
  }
  for(const f of residentialFaces){
    if(only&&only!==f.id||y<f.base+.25||y>f.top-.65)continue;
    const t=f.axis==='z'?x:z,n=f.axis==='z'?z:x,gap=(n-f.edge)*f.sign;
    if(t<f.lo||t>f.hi||gap<-.26||gap>contactMargin)continue;
    const positive=f.normal===0||f.normal===-Math.PI/2,remaining=positive?f.hi-t:t-f.lo;
    return {id:f.id,normal:f.normal,gap,fallback:remaining<Math.min(.68,(f.hi-f.lo)/2)?-1:1,positiveRoom:remaining,negativeRoom:(f.hi-f.lo)-remaining};
  }
  for(let i=0;i<cottagePlots.length;i++){
    const id='cottage-'+i;if(only&&only!==id)continue;
    const {x:cx,z:cz,r}=cottagePlots[i],size=cottageSizes[i],blocker=cottageBlocker(r)+WALL_RADIUS,dist=Math.hypot(x-cx,z-cz);
    if(dist<blocker-innerMargin||dist>r+.06+WALL_RADIUS+contactMargin)continue;
    const base=size.y;
    // Stay on the plaster, not the roof, whose collision is abstract.
    if(y<base+size.low+.25||y>base+size.h-.65)continue;
    const normal=Math.atan2(x-cx,z-cz);
    const c=curvedContact(id,x,z,cx,cz,cottageRunRadius(normal,y-base,r,size.low),blocker);
    if(c)return c;
  }
  for(let i=0;i<platforms.length;i++){
    const id='lip-'+i;if(only&&only!==id)continue;
    const p=platforms[i];
    // The lower platform body and underside are steeply tapered. Only
    // the real near-vertical upper lip is a wall-run surface; the narrow
    // height band also prevents extending the reach of high platforms.
    if(y<p.y-.32||y>=p.y-.12)continue;
    const c=curvedContact(id,x,z,p.x,p.z,p.r+.30,p.r+.30);
    if(c)return c;
  }
  return null;
}
// Ground affordance only near a surface the ordinary jump can reach.
export function wallApproachHint(x:number,y:number,z:number){
  for(const f of faces){
    const t=f.axis==='z'?x:z,n=f.axis==='z'?z:x,gap=(n-f.edge)*f.sign;
    if(t>=f.lo-WALL_RADIUS&&t<=f.hi+WALL_RADIUS&&gap>=-WALL_RADIUS&&gap<2.3&&y<wall.topY-.1)return true;
  }
  for(const f of residentialFaces){
    const t=f.axis==='z'?x:z,n=f.axis==='z'?z:x,gap=(n-f.edge)*f.sign;
    if(t>=f.lo&&t<=f.hi&&gap>=-.26&&gap<1.6&&y+2.15>=f.base+.25&&y<f.top-.65)return true;
  }
  for(const [i,p] of cottagePlots.entries()){const size=cottageSizes[i],base=size.y;if(Math.abs(Math.hypot(x-p.x,z-p.z)-(cottageBlocker(p.r)+WALL_RADIUS))<1.6&&(y+2.15>=base+size.low+.25&&y<base+size.h-.65))return true;}
  for(const p of platforms){if(y<p.y-.25&&y+2.15>=p.y-.32&&Math.abs(Math.hypot(x-p.x,z-p.z)-(p.r+.30))<1.6)return true;}
  return false;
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
