// Render-only HP transition. Never writes a pose, input, HP or room field.
// A newly observed downed actor is already down; no false stand/fall replay
// when joining a room or returning from a disconnected peer.
export const COOP_DOWN_SECONDS=.38,COOP_RISE_SECONDS=.68;
const clamp01=(n:number)=>Math.max(0,Math.min(1,Number.isFinite(n)?n:0));
export class CoopDownVisual{
 private id:number|null=null;
 private amount=0;
 sample(id:number|null,hp:number,dt:number){
  if(id===null){this.id=null;this.amount=0;return 0;}
  if(this.id!==id){this.id=id;this.amount=hp<=0?1:0;}
  else {
   const elapsed=Math.max(0,Math.min(.05,Number.isFinite(dt)?dt:0));
   this.amount=clamp01(this.amount+(hp<=0?elapsed/COOP_DOWN_SECONDS:-elapsed/COOP_RISE_SECONDS));
  }
  return this.amount*this.amount*(3-2*this.amount);
 }
}
// One knee folded toward the ground, the other planted forward; shoulders
// slump and the free hand braces. All angles are local to the same hero rig.
export const COOP_DOWN_POSE={lower:.25,hipPivot:.57,lean:1.04,roll:.13,head:.30,eye:.14,staffYaw:.78,staffElevation:.24,wispLower:.48} as const;
export function coopDownLeg(side:number){
 return side===-1?{thigh:-1.25,knee:1.85,ankle:-.60,roll:-.045}:{thigh:.14,knee:1.42,ankle:-1.56,roll:.055};
}
export function coopDownArm(side:number){
 return side===-1?{x:-1.04,y:-.09,z:-.22,elbow:-.14}:{x:-.64,y:.16,z:.29,elbow:-.60};
}
