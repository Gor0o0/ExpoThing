import { cameraClearance,cameraBoomEye,cameraSolids,type CameraSolid } from './camera-clearance';
import { height } from './island';
import type { Point } from './mesh';

// A cut can be placed beside a ruin, not just in the original open field.
// Keep the intended distance and look point: shrinking a 2.5 m portrait
// through the face is substantially worse than choosing its free side.
const offsets=[0,-.52,.52,-1.04,1.04,-1.57,1.57,-2.14,2.14,-2.67,2.67,Math.PI];
const pointClear=(p:Point,solids:readonly CameraSolid[])=>!solids.some(s=>s.kind==='box'
  ?p.every((v,i)=>v>=s.min[i]&&v<=s.max[i])
  :(p[0]-s.x)**2+(p[2]-s.z)**2<=s.r*s.r&&p[1]>=s.lo&&p[1]<=s.hi);
export type OathView={eye:Point;turn:number;preference:number};
export function oathClearView(look:Point,desired:Point,actor:Point,target:Point|null,preferred=0,returnWeight=1,solids:readonly CameraSolid[]=cameraSolids,floor:(x:number,z:number)=>number=height):OathView|null{
 const dx=desired[0]-look[0],dz=desired[2]-look[2];
 const distance=Math.hypot(dx,dz);
 if(distance<.45)return null;
 const minimum=target?Math.min(distance,4.2):Math.min(distance,1.85);
 const clear=(eye:Point)=>pointClear(eye,solids)&&eye[1]>=floor(eye[0],eye[2])+.4&&
   cameraClearance(look,eye,1,0,solids)===1&&cameraClearance(actor,eye,1,0,solids)===1&&
   (!target||cameraClearance(target,eye,1,0,solids)===1);
 // Retain whichever side was already chosen for this cut. During the
 // authored return, taper that selection toward user yaw only when clear.
 const choices=offsets.map(turn=>({turn,preference:turn}));
 if(preferred!==0)choices.unshift({turn:preferred*returnWeight,preference:preferred},{turn:preferred,preference:preferred});
 let shortened:OathView|null=null;
 for(const {turn,preference} of choices){
   const c=Math.cos(turn),s=Math.sin(turn),x=look[0]+dx*c+dz*s,z=look[2]+dz*c-dx*s;
   const eye:Point=turn===0?desired:[x,Math.max(desired[1],floor(x,z)+.53),z];
   if(clear(eye))return {eye,turn,preference};
   if(shortened)continue;
   const f=cameraClearance(look,eye,1,0,solids);
   if(f>=1||distance*f<minimum)continue;
   const near=cameraBoomEye(look,eye,f);
   if(clear(near))shortened={eye:near,turn,preference};
 }
 // Prefer a complete framing even on the opposite side. A shortened
 // view is a last resort and still cannot enter the wall or crop the face.
 return shortened;
}

// Remember the world-space view heading, not merely a relative offset.
// A wall-side candidate can disappear as the boom returns toward user yaw;
// directly switching to the next offset otherwise jumps across the caster.
export type OathMotion=OathView&{heading:number;constrained:boolean};
const wrap=(a:number)=>Math.atan2(Math.sin(a),Math.cos(a));
export function oathSteadyView(look:Point,desired:Point,actor:Point,target:Point|null,previous:OathMotion|null,dt:number,returnWeight=1,solids:readonly CameraSolid[]=cameraSolids,floor:(x:number,z:number)=>number=height):OathMotion|null{
 const dx=desired[0]-look[0],dz=desired[2]-look[2],distance=Math.hypot(dx,dz),raw=Math.atan2(dx,dz);
 if(distance<.45)return null;
 const minimum=target?Math.min(distance,4.2):Math.min(distance,1.85);
 const heading=(eye:Point)=>Math.atan2(eye[0]-look[0],eye[2]-look[2]);
 const motion=(v:OathView,constrained=false):OathMotion=>({...v,heading:heading(v.eye),constrained:constrained||v.turn!==0||v.eye!==desired});
 const chosen=oathClearView(look,desired,actor,target,previous?.preference??0,returnWeight,solids,floor);
 if(!previous)return chosen?motion(chosen):null;
 const limit=Math.max(0,Math.min(.15,dt))*5.2;
 const want=chosen?heading(chosen.eye):raw,step=wrap(want-previous.heading);
 // Unblocked authored motion keeps its exact existing camera, including
 // the original portrait/scene cut (previous is reset at that cut).
 if(chosen&&Math.abs(step)<=limit+1e-8)return motion(chosen);
 const clear=(eye:Point)=>pointClear(eye,solids)&&eye[1]>=floor(eye[0],eye[2])+.4&&
   cameraClearance(look,eye,1,0,solids)===1&&cameraClearance(actor,eye,1,0,solids)===1&&
   (!target||cameraClearance(target,eye,1,0,solids)===1);
 const fit=(a:number,preference:number):OathMotion|null=>{
   const nx=look[0]+distance*Math.sin(a),nz=look[2]+distance*Math.cos(a);
   let eye:Point=[nx,Math.max(desired[1],floor(nx,nz)+.53),nz];
   if(!clear(eye)){
     const f=cameraClearance(look,eye,1,0,solids);
     if(f>=1||distance*f<minimum)return null;
     eye=cameraBoomEye(look,eye,f);if(!clear(eye))return null;
   }
   return motion({eye,turn:wrap(a-raw),preference},true);
 };
 const pref=chosen?.preference??previous.preference,dir=Math.sign(step),advance=Math.min(Math.abs(step),limit);
 // First make the largest safe advance toward the authored clear side.
 // If a wall closes that arc, search this frame's other directions near
 // the old world heading rather than snapping to a far opposite shoulder.
 for(const fraction of [1,.75,.5,.25,0]){
   const candidate=fit(previous.heading+dir*advance*fraction,pref);
   if(candidate)return candidate;
 }
 for(const fraction of [.25,.5,.75,1]){
   const candidate=fit(previous.heading-(dir||1)*limit*fraction,pref);
   if(candidate)return candidate;
 }
 // If the tracked aim itself moved, the prior physical eye can still be
 // the closest safe point. A genuine sudden enclosure must favor not
 // entering a wall over a turn-rate guarantee.
 if(Math.hypot(previous.eye[0]-look[0],previous.eye[2]-look[2])>=minimum&&clear(previous.eye))
   return motion({eye:previous.eye,turn:wrap(heading(previous.eye)-raw),preference:pref},true);
 let nearest:OathMotion|null=null,best=Infinity;
 for(const offset of offsets){
   const candidate=fit(previous.heading+offset,pref);
   if(candidate&&Math.abs(offset)<best){nearest=candidate;best=Math.abs(offset);}
 }
 if(nearest)return nearest;
 return chosen?motion(chosen,true):null;
}
