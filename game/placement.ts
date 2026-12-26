import type { WindEvent } from './effects';
import type { Point } from './mesh';
import { smooth } from './animation';
import { height } from './island';

// Dynamic visual surfaces often ask for one terrain sample several times
// (adjacent triangle corners, overlapping strata, the same cast anchor).
// Keep an exact, bounded, per-WindGeometry scratch table for one build.
// A collision merely recomputes the original height. No approximation,
// quantization, cross-frame state or gameplay height cache is involved.
const CACHE_BITS=10,CACHE_SIZE=1<<CACHE_BITS,CACHE_MASK=CACHE_SIZE-1;
export class EffectHeightMemo{
  private readonly coords=new Float64Array(CACHE_SIZE*3);
  private readonly used=new Uint32Array(CACHE_SIZE);
  private readonly pair=new Float64Array(2);
  private readonly words=new Uint32Array(this.pair.buffer);
  private generation=1;
  begin(){
    this.generation=(this.generation+1)>>>0;
    if(this.generation===0){this.used.fill(0);this.generation=1;}
  }
  sample(x:number,z:number){
    // Hash both halves of each original double. The exact coordinate
    // comparison is separate, preserving even signed zero; non-finite
    // inputs retain their original terrain behaviour.
    if(!Number.isFinite(x)||!Number.isFinite(z))return height(x,z);
    this.pair[0]=x;this.pair[1]=z;
    const w=this.words;
    let h=Math.imul(w[0]^w[1],0x9e3779b1)^Math.imul(w[2]^w[3],0x85ebca77);
    h^=h>>>16;
    const i=h&CACHE_MASK,at=i*3,a=this.coords;
    if(this.used[i]===this.generation&&Object.is(a[at],x)&&Object.is(a[at+1],z))return a[at+2];
    const y=height(x,z);a[at]=x;a[at+1]=z;a[at+2]=y;this.used[i]=this.generation;
    return y;
  }
}
let activeMemo:EffectHeightMemo|undefined;
// Only the synchronous visual build uses the scratch table. Standalone
// exported effect helpers and camera/logic height queries remain pure.
// The previous context is restored even on error or nested builds.
export function withEffectHeightMemo<T>(memo:EffectHeightMemo,build:()=>T):T{
  const previous=activeMemo;memo.begin();activeMemo=memo;
  try{return build();}finally{activeMemo=previous;}
}
export function effectTerrainHeight(x:number,z:number){return activeMemo?activeMemo.sample(x,z):height(x,z);}

// At the foot of an effect we conform to the island. Floating platforms and
// the upper edge of a volumetric effect stay on their original plane.
export function effectGroundY(e:WindEvent,x:number,z:number,h=0){
  if(Math.abs(h)>=1.15)return e.y+h;
  const origin=effectTerrainHeight(e.x,e.z);
  const surface=Math.abs(e.y-origin)<.80?effectTerrainHeight(x,z)-origin:0;
  return e.y+h+surface*(1-smooth(Math.abs(h)/1.15));
}

// Capture a local coordinate system at release. The basis never depends on
// the current view matrix or on any later motion of the caster.
export function placement(e:WindEvent){
  const F:Point=[Math.sin(e.angle),0,Math.cos(e.angle)];
  const R:Point=[-F[2],0,F[0]];
  const origin=effectTerrainHeight(e.x,e.z);
  const grounded=Math.abs(e.y-origin)<.80;
  function point(r:number,h:number,d=0):Point{
    return [e.x+R[0]*r+F[0]*d,e.y+h,e.z+R[2]*r+F[2]*d];
  }
  function foot(r:number,h:number,d=0):Point{
    const p=point(r,h,d);
    if(grounded&&Math.abs(h)<1.15)p[1]+=(effectTerrainHeight(p[0],p[2])-origin)*(1-smooth(Math.abs(h)/1.15));
    return p;
  }
  return {F,R,point,foot};
}
