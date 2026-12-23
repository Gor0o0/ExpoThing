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
