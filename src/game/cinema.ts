import { clamp, type Point } from './mesh';
import { height, cottagePlots, mills, platforms, trees, platformBodyDepth, platformBodyRadius } from './island';
import { mixPose, smooth, ULT_DURATION, ULT_IMPACT } from './animation';
import { riftBeat, WORLD_RETURN } from './rift';
import { SKY_PULL } from './storm';

export type Shot = {eye: Point; target: Point; roll: number; fov: number};
export type Origin = {x:number;y:number;z:number;angle:number};
const arc=(angle:number)=>Math.atan2(Math.sin(angle),Math.cos(angle));
// Keep the final wide shot and the drawn-world shot on the same side of
// the cast axis. Before 0.0.197 the lens crossed from the front quarter
// to the rear quarter at the hard cut, visibly reversing the character.
const STORM_EXIT_ANGLE=1.27;
export const ruptureHeading=(angle:number,side:number,reveal:number,pull:number,recoil:number)=>
  angle+side*(STORM_EXIT_ANGLE+.43+.035*reveal+.030*pull-.022*recoil);

// Pick once, before the cut, so a nearby canopy cannot flip the lens while
// the slash is in progress. Test the actual eye path up to the actor.
export function chooseSide(p:Origin){
  const score=(a:number)=>{
    let cost=0;
    for(let i=1;i<=9;i++){
      const u=i/9,d=6.9*u,x=p.x+Math.sin(a)*d,z=p.z+Math.cos(a)*d,y=p.y+1+2.7*u;
      const wall=(ox:number,oz:number,r:number,scale:number)=>{
        cost+=Math.max(0,r+.52-Math.hypot(x-ox,z-oz))*scale*u;
      };
      for(const [x,z,r] of trees)wall(x,z,3.8*r,1.1);
      for(const p of cottagePlots)wall(p.x,p.z,p.r+.44,1.5);
      for(const [x,z,r] of mills)wall(x,z,3*r,1.5);
      for(const q of platforms)if(y<q.y+.36&&y>q.y-platformBodyDepth(q)-.35)wall(q.x,q.z,platformBodyRadius(q,y),3);
      cost+=Math.max(0,height(x,z)+.6-y)*3;
    }
    return cost;
  };
  // Prefer the established side when both new paths are viable; score the
  // new physical camera corridor as well as the old exit corridor.
  const cost=(side:number)=>score(ruptureHeading(p.angle,side,1,1,0))+.55*score(p.angle+Math.PI-side*.94);
  return cost(-1)<=cost(1)?-1:1;
}

// The first three cuts share the actual animated origin and change the
// lens as well as the distance. The fourth keeps the sword low in frame,
// leaving the upper two thirds for the pressure spiral.
export function stormShot(p:Origin,age:number,side:number,lift:number):Shot{
  const {x,y,z,angle}=p;
  const R:Point=[Math.cos(angle),0,-Math.sin(angle)];
  const F:Point=[Math.sin(angle),0,Math.cos(angle)];
  const local=(r:number,h:number,f:number):Point=>[
    x+R[0]*r+F[0]*f,y+h+lift,z+R[2]*r+F[2]*f
  ];
  if(age<.455){
    const u=smooth((age-.10)/.355);
    // A close insert of the gathering seal, then the existing hard cut
    // reveals the raised sword. Preserve the frontal hand separation
    // while tightening the lens and deliberately leaving the sword partly
    // outside the upper-right frame during the very first gesture.
    return {eye:local(.42-.46*u,1.21-.11*u,1.72+.24*u),
      target:local(-.60+.13*u,1.22+.13*u,.34),fov:.82-.075*u,roll:.13-.09*u};
  }
  if(age<1.135){
    const u=smooth((age-.455)/.68);
    return {eye:local(-.81+1.36*u,.26+.36*u,2.38-.42*u),
      target:local(.11,1.86-.21*u,.02),fov:1.09-.13*u,roll:-.10+.16*u};
  }
  if(age<SKY_PULL){
    const u=smooth((age-1.135)/(SKY_PULL-1.135));
    return {eye:local(.37-.44*u,1.30+.19*u,1.48-.27*u),
      target:local(.04,1.43,.09),fov:.89-.06*u,roll:.065-.09*u};
  }
  const pull=smooth((age-SKY_PULL)/.55),rush=smooth((age-2.25)/.53);
  const a=angle+side*(.96+.12*pull+.19*rush),d=8.94+6.78*pull-3.65*rush;
  const eye:Point=[x+Math.sin(a)*d,y+2.9+3.3*pull-.43*rush,z+Math.cos(a)*d];
  // During the monochrome impact the lens rises a little farther, letting
  // the silhouette leave through the lower edge beneath the passing brush.
  // This is a framing move only; the character pose cuts are unchanged.
  const inkExit=.62*smooth((age-2.77)/.24)*(1-smooth((age-3.08)/.19));
  const target:Point=[x-Math.cos(a)*d*.046,y+3.45+d*(.135+.11*rush)+inkExit,z+Math.sin(a)*d*.046];
  return {eye,target,fov:1.06-.10*pull-.04*rush,roll:-.15+.28*pull-.17*rush};
}

// Recovery begins while the rift is already dissolving, before the HUD
// returns. The HUD is mounted a little early at zero opacity.
export const ULT_HUD_MOUNT=5.56;
export const ULT_RETURN_BEGIN=4.90;
export const ULT_RETURN_SETTLED=5.96;
// Let the focus and lens settle just ahead of the orbit, then leave a
// short fully ordinary camera beat before input/HUD finish returning.
// The opening closeups and deliberately sharp drawn-world cut are untouched.
export function ultimateRecoveryBeat(age:number){
  return {
    orbit:smooth((age-ULT_RETURN_BEGIN)/(ULT_RETURN_SETTLED-ULT_RETURN_BEGIN)),
    focus:smooth((age-ULT_RETURN_BEGIN)/(5.91-ULT_RETURN_BEGIN)),
    lens:smooth((age-ULT_RETURN_BEGIN)/(5.93-ULT_RETURN_BEGIN))
  };
}
export const ultimateHudOpacity=(left:number)=>left>0?
  smooth((ULT_DURATION-left-5.62)/.42):1;

export function ruptureShot(p:Origin,age:number,side:number,idle:Shot):Shot{
  const time=age-ULT_IMPACT;
  const {strike,recoil}=riftBeat(time);
  const reveal=smooth((age-WORLD_RETURN)/.32);
  const pull=smooth((time-.12)/.77);
  const recovery=ultimateRecoveryBeat(age),rest=recovery.orbit;
  const following=1-recovery.lens;
  const d=5.75+.28*reveal-.63*strike+.36*recoil+1.09*pull;
  // The lens is *beside* the cut. One end remains at the actor and the
  // distant seal stays in the opposite third. Return around, not through,
  // the avatar even when the user has rotated the camera by 180 degrees.
  const phi=ruptureHeading(p.angle,side,reveal,pull,recoil);
  const idleAngle=Math.atan2(idle.eye[0]-p.x,idle.eye[2]-p.z);
  const a=phi+arc(idleAngle-phi)*rest;
  const radius=mixPose(d,Math.hypot(idle.eye[0]-p.x,idle.eye[2]-p.z),rest);
  const x=p.x+Math.sin(a)*radius,z=p.z+Math.cos(a)*radius;
  const y=p.y+3.06-.18*reveal+.48*recoil+1.03*pull;
  const eye:Point=[x,Math.max(mixPose(y,idle.eye[1],rest),height(x,z)+.53),z];
  const depth=3.10+.46*pull;
  const target:Point=[
    mixPose(p.x+Math.sin(p.angle)*depth,idle.target[0],recovery.focus),
    mixPose(p.y+1.46+.15*pull+.04*strike,idle.target[1],recovery.focus),
    mixPose(p.z+Math.cos(p.angle)*depth,idle.target[2],recovery.focus)
  ];
  const kick=Math.sin(clamp(time/.34)*Math.PI*2)*recoil;
  return {eye,target,roll:mixPose(side*(-.10+.045*reveal+.035*kick),idle.roll,recovery.lens),
    fov:idle.fov+following*(-.055+.056*strike+.105*pull)};
}
