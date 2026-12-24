// Keep the day scene readable through light attacks: the blade's local
// illumination carries them, while seals and the finisher can dim the world.
export function bladeLighting(full: boolean, normalBlade: boolean, hitPulse: number) {
  return {
    wash: hitPulse * (full ? (normalBlade ? .19 : .25) : normalBlade ? .055 : .25),
    vignette: hitPulse * (full || !normalBlade ? .11 : .04),
    local: hitPulse * (full ? .62 : normalBlade ? .43 : .28),
    sceneDim: hitPulse * (full ? .69 : normalBlade ? .18 : .52),
  };
}
export function strikeAnticipationDim(combo: number, weight: number) {
  return weight * (combo >= 3 ? .66 : .15);
}

// A small, short material response instead of covering the spirit with
// a white silhouette. Keep its actual squash and recoil independently.
export function spiritHitTint(age:number):number {
  if(age<0||age>=.125)return 0;
  const u=Math.min(1,Math.max(0,(age-.018)/.107));
  return .24*(1-u*u*(3-2*u));
}

// A square compression front tied to the fourth strike's real contact.
// Scale relative to the existing square radius rather than screen center.
export function prismRefractionBeat(age:number){
  const clamp=(n:number)=>Math.max(0,Math.min(1,n));
  const ease=(n:number)=>{const u=clamp(n);return u*u*(3-2*u);};
  const travel=ease((age-.35)/.48);
  return {radius:3.52+2.03*travel,height:.48+.93*travel,
    strength:.038*ease((age-.35)/.075)*(1-ease((age-.49)/.35))};
}
// The descending slab squeezes air outward before its own ground flash.
// This separate spherical front reaches beyond the four square edges;
// it uses the existing post-process wave rather than another render pass.
export function prismAirPressureBeat(age:number){
  const ease=(n:number)=>{const u=Math.max(0,Math.min(1,n));return u*u*(3-2*u);};
  const u=ease((age-.285)/.54);
  return {radius:1.55+5.25*u,height:1.32+.36*u,
    strength:.043*ease((age-.285)/.11)*(1-ease((age-.43)/.41))};
}
export type UV=[number,number];
// A projected quad can become degenerate if the camera is inside a plane.
// Reject nonconvex or nearly edge-on projections rather than injecting
// any discontinuity into the whole screen.
export function validPrismProjection(points:readonly UV[]){
  if(points.length!==4||!points.every(p=>p.every(Number.isFinite)))return false;
  let winding=0;
  for(let i=0;i<4;i++){
    const a=points[i],b=points[(i+1)%4],c=points[(i+2)%4];
    const cross=(b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0]);
    if(Math.abs(cross)<.00015)return false;
    const sign=Math.sign(cross);
    if(winding!==0&&winding!==sign)return false;
    winding=sign;
  }
  return true;
}

// A foreground spirit must still be readable as an enemy. Fade the
// complete model only if its generous ellipsoid crosses the sightline
// to the actual character, not simply because it is close to the camera.
// An enemy telegraph retains a stronger minimum silhouette.
export function spiritVisibility(eye:readonly number[],hero:readonly number[],center:readonly number[],threat=false){
  const radius=[.86,1.02,.86];
  let obstruction=0;
  for(const height of [.74,1.38,1.85]){
    const target=[hero[0],hero[1]+height,hero[2]];
    const axis=target.map((v,i)=>v-eye[i]);
    const depth=axis.reduce((s,v,i)=>s+v*(center[i]-eye[i]),0)/Math.max(1e-6,axis.reduce((s,v)=>s+v*v,0));
    // Behind the player (including nearby melee targets) remains solid.
    if(depth<=-.08||depth>=.94)continue;
    const a=eye.map((v,i)=>(v-center[i])/radius[i]),b=target.map((v,i)=>(v-center[i])/radius[i]);
    const d=b.map((v,i)=>v-a[i]);
    const t=Math.max(0,Math.min(1,-a.reduce((s,v,i)=>s+v*d[i],0)/Math.max(1e-6,d.reduce((s,v)=>s+v*v,0))));
    const distance=Math.hypot(...a.map((v,i)=>v+d[i]*t));
    const ease=(v:number)=>{const u=Math.max(0,Math.min(1,v));return u*u*(3-2*u);};
    obstruction=Math.max(obstruction,(1-ease((distance-.56)/.65))*ease((.94-depth)/.15));
  }
  return 1-(threat?.37:.64)*obstruction;
}
export function easeSpiritVisibility(previous:number,target:number,dt:number){
  return previous+(target-previous)*(dt===0?1:1-Math.exp(-dt*(target<previous?22:9)));
}
