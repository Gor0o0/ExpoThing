import { clamp } from './mesh';

// A compact, one-time ambient contact field on the actual terrain
// lattice. This is not a second broad cast-shadow bake: its soft edges
// terminate just beyond the physical feet of trees, houses and rocks.
// The field is independent of the seeded terrain colour stream.
export const CONTACT_GRID_SIDE=177,CONTACT_GRID_STEP=.625,CONTACT_GRID_MIN=-55;
export function bakeTerrainContact(obstacles:readonly (readonly number[])[]){
  const n=CONTACT_GRID_SIDE,h=CONTACT_GRID_STEP,start=CONTACT_GRID_MIN;
  const occlusion=new Float32Array(n*n);
  for(const [x,z,r] of obstacles){
    // Tiny sign/rail pegs should not leave conspicuous dark speckles.
    if(r<.28)continue;
    // Large masonry collision discs are slightly inset from the visible
    // walls. Keep their stronger shadow through the physical wall foot.
    const inner=r*(r<1?.68:.94),outer=r+.95+Math.min(r,2)*.24;
    const w=clamp(.7+r*.19,.73,1),offset=.085*r;
    const X=x+offset,Z=z-offset*.58;
    const i0=Math.max(0,Math.floor((X-outer-start)/h)),i1=Math.min(n-1,Math.ceil((X+outer-start)/h));
    const j0=Math.max(0,Math.floor((Z-outer-start)/h)),j1=Math.min(n-1,Math.ceil((Z+outer-start)/h));
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
      const d=Math.hypot(start+i*h-X,start+j*h-Z);
      if(d>=outer)continue;
      const t=clamp((d-inner)/(outer-inner));
      const a=w*(1-t*t*(3-2*t)),k=j*n+i;
      // Use maximum, not addition: overlapping feet never create an
      // unnaturally black patch or increase the baked value above one.
      occlusion[k]=Math.max(occlusion[k],a);
    }
  }
  return occlusion;
}

// Sample the same diagonal interpolation as the terrain triangles.
// Grass roots receive this existing field; their weighted tips remain
// brighter and movable, like actual sunlit blades over a shaded root.
export function sampleTerrainContact(field:Float32Array,x:number,z:number){
  const n=CONTACT_GRID_SIDE,h=CONTACT_GRID_STEP,start=CONTACT_GRID_MIN;
  const gx=(x-start)/h,gz=(z-start)/h,i=Math.floor(gx),j=Math.floor(gz);
  if(i<0||j<0||i>=n-1||j>=n-1)return 0;
  const u=gx-i,v=gz-j,A=field[j*n+i],D=field[(j+1)*n+i+1];
  return u>=v?A*(1-u)+field[j*n+i+1]*(u-v)+D*v:A*(1-v)+field[(j+1)*n+i]*(v-u)+D*u;
}
