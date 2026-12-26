import { coastTerraceLookout,height } from './island';
import { Mesh,TAU,type Point } from './mesh';

// A discovered wind pocket at the western coastal lookout. It is not a
// permanent lift or timed race: the temporary updraft can be called again
// whenever the player returns, while the hidden aerial cache pays once.
export type WindCacheProgress='hidden'|'discovered'|'complete';
export const WIND_CACHE_START={...coastTerraceLookout,r:1.55};
const floor=height(WIND_CACHE_START.x,WIND_CACHE_START.z);
const liftRadius=1.8;
// The lookout slopes toward the sea; use its lowest local terrain sample
// so any valid grounded activation lies inside the updraft.
const liftFloor=Math.min(floor,...Array.from({length:3*32},(_,i)=>{const a=TAU*(i%32)/32,r=liftRadius*(1+Math.floor(i/32))/3;return height(WIND_CACHE_START.x+Math.cos(a)*r,WIND_CACHE_START.z+Math.sin(a)*r);}));
export const WIND_CACHE_LIFT={x:WIND_CACHE_START.x,z:WIND_CACHE_START.z,r:liftRadius,base:liftFloor-.20,top:floor+5.8};
const tx=-30.7,tz=22.8;
export const WIND_CACHE_RING={x:tx,z:tz,y:floor+7.5,r:1.55,vertical:1.45,angle:Math.atan2(tx-WIND_CACHE_START.x,tz-WIND_CACHE_START.z)};
export const WIND_CACHE_SECONDS=12,WIND_CACHE_REWARD=6;
export const validateWindCache=(raw:unknown):WindCacheProgress=>raw==='complete'||raw==='discovered'?raw:'hidden';
export const windCacheCoins=(raw:unknown)=>validateWindCache(raw)==='complete'?WIND_CACHE_REWARD:0;
export function windCacheStartNearby(x:number,y:number,z:number){
  return Number.isFinite(x+y+z)&&Math.hypot(x-WIND_CACHE_START.x,z-WIND_CACHE_START.z)<=WIND_CACHE_START.r&&Math.abs(y-height(x,z))<.5;
}
export function windCacheRingOccupied(x:number,y:number,z:number){
  return Number.isFinite(x+y+z)&&Math.hypot(x-WIND_CACHE_RING.x,z-WIND_CACHE_RING.z)<=WIND_CACHE_RING.r&&Math.abs(y+.9-WIND_CACHE_RING.y)<=WIND_CACHE_RING.vertical;
}
// Small ground-conforming glyph, authored at the actual launch point.
// This is only a visible clue; it adds no obstacle or fake collision.
export function windCacheMarkerMesh(){
  const m=new Mesh(),p=(a:number,r:number):Point=>{
    const x=Math.sin(a)*r,z=Math.cos(a)*r;
    return [x,height(WIND_CACHE_START.x+x,WIND_CACHE_START.z+z)-floor+.065,z];
  };
  for(let i=0;i<32;i++){
    const a=TAU*i/32,b=TAU*(i+1)/32;
    m.quad(p(a,1.05),p(b,1.05),p(b,1.15),p(a,1.15),i%4===0?0xffdfa0:0x74e4dc,0xc0fff0);
    if(i%4===0)m.tri(p(a,.67),p(a-.12,.94),p(a+.12,.94),0xffe6a8,0x81daca,0x81daca);
  }
  for(const s of [-1,1])for(let i=0;i<12;i++){
    const a=i/12*Math.PI,b=(i+1)/12*Math.PI,r=.39+.23*i/12;
    m.quad(p(a+s*Math.PI/2,r),p(b+s*Math.PI/2,r+.02),p(b+s*Math.PI/2,r+.07),p(a+s*Math.PI/2,r+.05),0x6cbfc0,0xefffea);
  }
  return m;
}
// Two overlapping thin rings form the aerial cache, local XY plane. The
// renderer rotates its normal along the launch-to-cache flight direction.
export function windCacheRingMesh(){
  const m=new Mesh(),p=(a:number,r:number,z:number):Point=>[Math.sin(a)*r,Math.cos(a)*r,z];
  for(let i=0;i<32;i++){
    const a=TAU*i/32,b=TAU*(i+1)/32;
    for(const z of [-.035,.035]){
      m.quad(p(a,1.28,z),p(b,1.28,z),p(b,1.40,z),p(a,1.40,z),i%8===0?0xffda94:0x61d8e6,0xc6fff3);
      if(i%4===0)m.tri(p(a,1.17,z),p(a-.06,1.27,z),p(a+.06,1.27,z),0xffdf9a,0xfff1c7,0x8be4dd);
    }
    m.quad(p(a,1.40,-.035),p(b,1.40,-.035),p(b,1.40,.035),p(a,1.40,.035),0x81e2e8,0xb8fff0);
  }
  for(const s of [-1,1])m.tri([0,.27,s*.04],[-.18,0,s*.04],[0,-.27,s*.04],0xffefa8,0x86eee4,0xffbf55);
  for(const s of [-1,1])m.tri([0,.27,s*.04],[.18,0,s*.04],[0,-.27,s*.04],0xffefa8,0x86eee4,0xffbf55);
  return m;
}
