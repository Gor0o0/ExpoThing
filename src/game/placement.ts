import type { WindEvent } from './effects';
import type { Point } from './mesh';
import { smooth } from './animation';
import { height } from './island';

// At the foot of an effect we conform to the island. Floating platforms and
// the upper edge of a volumetric effect stay on their original plane.
export function effectGroundY(e:WindEvent,x:number,z:number,h=0){
  if(Math.abs(h)>=1.15)return e.y+h;
  const origin=height(e.x,e.z);
  const surface=Math.abs(e.y-origin)<.80?height(x,z)-origin:0;
  return e.y+h+surface*(1-smooth(Math.abs(h)/1.15));
}

// Capture a local coordinate system at release. The basis never depends on
// the current view matrix or on any later motion of the caster.
export function placement(e:WindEvent){
  const F:Point=[Math.sin(e.angle),0,Math.cos(e.angle)];
  const R:Point=[-F[2],0,F[0]];
  const origin=height(e.x,e.z);
  const grounded=Math.abs(e.y-origin)<.80;
  function point(r:number,h:number,d=0):Point{
    return [e.x+R[0]*r+F[0]*d,e.y+h,e.z+R[2]*r+F[2]*d];
  }
  function foot(r:number,h:number,d=0):Point{
    const p=point(r,h,d);
    if(grounded&&Math.abs(h)<1.15)p[1]+=(height(p[0],p[2])-origin)*(1-smooth(Math.abs(h)/1.15));
    return p;
  }
  return {F,R,point,foot};
}
