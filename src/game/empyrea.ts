import { Mesh, clamp, mix, TAU, type Point } from './mesh';
import { ray, flare } from './light';
import type {ClipFrustum} from './static-visibility';
export type RiteColor=0|1|2;
export type RiteDashInput='keyboard'|'touch';
export const RITE_HOLD=.34,RITE_DOUBLE=.30,RITE_PRAYER_DAMAGE=.3;
export const RITE_PICK_BUFFER=.12;
export const RITE_YELLOW_DURATION=.22,RITE_YELLOW_DISTANCE=2.5;
export function riteYellowDistance(age:number){const u=clamp(age/RITE_YELLOW_DURATION);return RITE_YELLOW_DISTANCE*u*u*(3-2*u);}
export function riteYellowPose(age:number){const u=clamp(age/.48),rise=clamp(age/.045);return Math.sin(Math.PI*u)**.7*rise;} // Prototype input window; not a measured PGR timing.

// Release the Yellow skill with a direction-aware casting turn. It is
// the avatar rig only: target angle, committed translation, collision,
// invulnerability and the existing 0.48s animation window stay unchanged.
export function riteYellowMotion(age:number,facing:number,travel:number){
 const u=clamp(age/.48),ease=(x:number)=>{const a=clamp(x);return a*a*(3-2*a);};
 const weight=ease(u/.15)*(1-ease((u-.61)/.39)),travelWeight=ease(u/.17)*(1-ease((u-.40)/.38));
 const delta=Math.atan2(Math.sin(travel-facing),Math.cos(travel-facing));
 const sign=Math.abs(delta)>.09?Math.sign(delta):1;
 const twist=sign*(.72*Math.sin(Math.PI*u*2)*weight+.22*weight);
 const release=ease((u-.29)/.22)*(1-ease((u-.66)/.34));
 return {weight,release,side:sign,yaw:delta*.73*travelWeight+twist,
  roll:sign*.25*Math.sin(Math.PI*u)*weight,lean:.29*travelWeight-.15*release,
  lift:.10*weight+.10*release,reach:.68*travelWeight+.42*release};
}
export function riteYellowLeg(age:number,facing:number,travel:number,side:number){
 const p=riteYellowMotion(age,facing,travel),lead=side===p.side;
 return {weight:p.weight,thigh:lead?-.68+.52*p.release:.39-.18*p.release,
  knee:lead?.92-.48*p.release:.51-.23*p.release,
  ankle:lead?-.17:-.30,roll:side*(lead?.24:.12)};
}

export type RiteFx='beam'|'red'|'yellow'|'blue'|'prayer'|'ripple'|'purity'|'chaos'|'domain'|'oath';
export type RiteBeat=0|1|2;
export type RiteEffect={type:RiteFx;strength:number;color?:RiteColor;beat?:RiteBeat;fadeAge?:number;caster?:Point;travelAngle?:number;domainChoice?:boolean};
export const RITE_PRAYER_FADE=.24;
export function ritePrayerAlpha(age:number,fadeAge?:number){
 const rise=clamp(age/.14),ease=(x:number)=>{const u=clamp(x);return u*u*(3-2*u);};
 return ease(rise)*(fadeAge===undefined?1-ease((age-5)/RITE_PRAYER_FADE):1-ease((age-fadeAge)/RITE_PRAYER_FADE));
}
export function ritePrayerCue(phase:RiteState['phase'],action:RiteFx,age:number){
 const ease=(x:number)=>{const u=clamp(x);return u*u*(3-2*u);};
 if(phase==='prayer'){
  const gather=action==='prayer'?ease(age/.15):1;
  const open=action==='ripple'?Math.sin(Math.PI*clamp(age/.38))**.8:0;
  return {weight:gather,open,lift:.08*gather+.09*open};
 }
 if(phase==='finish'&&(action==='purity'||action==='chaos')){
  const weight=1-ease((age-.16)/.65),open=action==='chaos'?ease(age/.11)*(1-ease((age-.40)/.38)):ease(age/.14)*(1-ease((age-.28)/.47));
  return {weight,open,lift:.08*weight+(action==='chaos'?.05:.10)*open};
 }
 return {weight:0,open:0,lift:0};
}
// Ready-state channel: a compact floating stance, not the broad Oath
// release. The second choice's existing .30s gate and natural timeout
// provide a graceful exit; no animation can delay or accept an input.
export function ritePrayerChannel(age:number,remaining:number,still=1){
 const appear=smoothR(age/.16),leave=smoothR(remaining/.16);
 const weight=appear*leave*clamp(still),gather=smoothR((age-.035)/.23);
 const breath=.5+.5*Math.sin(age*3.1-.7);
 return {weight,gather,breath,hover:weight*(.11+.10*gather+.026*breath),head:weight*(.09+.13*gather),
  lean:.04+.08*gather};
}
export function ritePrayerChannelLeg(age:number,remaining:number,side:number,still=1){
 const p=ritePrayerChannel(age,remaining,still),lead=side===1;
 return {weight:p.weight,thigh:lead?-.21-.07*p.gather:.19+.09*p.gather,
  knee:lead?.21+.04*p.breath:.42+.07*p.breath,ankle:lead?-.13:-.20,roll:side*.045};
}
// The original two crystals gently gather before the chest. This
// specifies only the transforms of those existing props and lights.
export function ritePrayerChannelWisp(age:number,side:number){
 const theta=age*2.35+side*Math.PI*.5;
 return {x:side*(.66+.10*Math.sin(theta)),y:1.47+.13*Math.cos(theta),z:.56+.18*Math.sin(theta),
  yaw:side*(.34+.16*Math.cos(theta)),roll:side*(.24+.15*Math.sin(theta))};
}
// A short airborne-looking invocation of each ordinary Prayer choice.
// This settles before the next accepted selection .30s later. The free
// hand leads the target's pressure bloom while the staff stays gripped.
export function ritePrayerChoiceGesture(age:number,pick:number,still=1){
 const ease=(v:number)=>{const u=clamp(v);return u*u*(3-2*u);};
 const weight=ease(age/.055)*(1-ease((age-.175)/.125))*clamp(still);
 const gather=ease(age/.035)*(1-ease((age-.07)/.10));
 const open=ease((age-.035)/.10)*(1-ease((age-.19)/.11));
 const side=pick===2?-1:1;
 return {weight,gather,open,side,hover:weight*(.08+.135*open),yaw:side*.19*weight*open,
  roll:-side*.085*weight*open,lean:.12*gather-.19*open,head:.19*gather*weight-.15*open*weight};
}
export function ritePrayerChoiceLeg(age:number,pick:number,side:number,still=1){
 const p=ritePrayerChoiceGesture(age,pick,still),lead=side===p.side;
 return {weight:p.weight,thigh:lead?-.26-.12*p.open:.24+.11*p.open,
  knee:lead?.21:.58+.16*p.open,ankle:lead?-.13:-.27,roll:side*(.06+.075*p.open)};
}
// Within the eclipse each of the three target waves has its own short
// physical invocation: upward spiral, sideward sweep, then a crossed
// gathering into a broad release. The original 0.30s selection gate owns
// the complete envelope; a quick next pick never waits on the animation.
export function riteDomainChoiceGesture(age:number,ordinal:number,still=1){
 const index=ordinal===1?1:ordinal===2?2:ordinal===3?3:0;
 const ease=(v:number)=>{const u=clamp(v);return u*u*(3-2*u);};
 const weight=index?ease(age/.055)*(1-ease((age-.205)/.095))*clamp(still):0;
 const gather=ease(age/.075)*(1-ease((age-.085)/.075)),release=ease((age-.075)/.10)*(1-ease((age-.218)/.082));
 const yaw=index===1?.18*gather-.24*release:index===2?-.31*gather+.36*release:.17*gather-.14*release;
 const roll=index===1?-.10*release:index===2?.18*gather-.21*release:.08*gather-.06*release;
 const lean=index===1?-.18*release:index===2?.12*gather+.16*release:.25*gather-.24*release;
 return {weight,index,gather,release,yaw:weight*yaw,roll:weight*roll,lean,
  hover:weight*(index===1?.13+.13*release:index===2?.11+.12*gather:.11+.16*release),
  head:weight*(index===1?-.22*release:index===2?.10*gather-.05*release:.16*gather-.18*release),
  staffYaw:index===1?.18+.23*release:index===2?-.24+.92*release:.46-.72*gather+.44*release,
  staffElevation:index===1?1.12+.45*release:index===2?.84-.48*release:1.04+.26*release,
  staffTwist:index===1?.20:index===2?.32+.58*release:.39-.24*release};
}
export function riteDomainChoiceArm(age:number,ordinal:number,side:number,still=1){
 const p=riteDomainChoiceGesture(age,ordinal,still),right=side===1,{index,gather:g,release:r,weight}=p;
 if(index===1)return {weight,x:right?-1.40-.79*r:-.78-.38*r,y:right?.34-.21*g:-.20-.38*r,z:side*(right?.44+.21*r:.57+.79*r),elbow:right?-.58+.35*r:-.80+.45*r};
 if(index===2)return {weight,x:right?-.92-.28*g+.63*r:-1.22-.38*r,y:right?.24+.67*r:-.09-.42*r,z:side*(right?.51+.76*r:.43+.63*r),elbow:right?-.69+.44*r:-.57+.32*r};
 return {weight,x:right?-1.31-.23*g-.30*r:-1.05-.29*g-.47*r,y:right?-.37*g+.42*r:.29*g-.42*r,z:side*(.29+.17*g+1.02*r),elbow:-.63-.43*g+.74*r};
}
export function riteDomainChoiceLeg(age:number,ordinal:number,side:number,still=1){
 const p=riteDomainChoiceGesture(age,ordinal,still),lead=side===(p.index===2?-1:1);
 return {weight:p.weight,thigh:p.index===3?-.22-.15*p.gather:lead?-.34-.12*p.release:.23+.11*p.gather,
  knee:p.index===3?.34+.43*p.gather:lead?.21+.17*p.gather:.51+.14*p.gather,
  ankle:lead?-.12:-.24,roll:side*(p.index===3?.12:.08+.08*p.release)};
}
// A distinct graceful Purity invocation on the existing release clock.
// This is an avatar-only pose: there is no movement, height, input or
// damage change. Begin at the previous Prayer pose, lift on opening,
// extend the free hand, then return to the ordinary grounded rig.
export function ritePurityGesture(age:number,still=1){
 const ease=(v:number)=>{const u=clamp(v);return u*u*(3-2*u);};
 const weight=ease(age/.16)*(1-ease((age-.54)/.45))*clamp(still);
 const open=ease((age-.08)/.20)*(1-ease((age-.46)/.37));
 return {weight,open,hover:weight*(.16+.15*open),lean:-.14-.09*open,
  roll:-.065*weight*open,yaw:.17*weight*open,head:-.19*weight*open};
}
export function ritePurityLeg(age:number,side:number,still=1){
 const p=ritePurityGesture(age,still),lead=side===-1;
 return {weight:p.weight,thigh:lead?-.14-.05*p.open:.23+.13*p.open,
  knee:lead?.11:.61+.12*p.open,ankle:lead?-.11:-.22,roll:-side*(.06+.075*p.open)};
}
// Short matching pose envelope: each normal strike releases into the next input.
export function riteBeamCue(age:number,beat:RiteBeat){
 const u=clamp(age/.28),weight=Math.sin(Math.PI*u)**.65;
 return {weight,side:beat===0?1:beat===1?-1:0,open:beat===2?.75:.22,lift:beat===2?.35:.12};
}
// A short airborne-looking *render pose*, not physical levitation.
// Three different stances are bound to the existing .28s attack window.
// The feet, hips, free arm and staff share the same exact zero endpoints.
export function riteNormalMotion(age:number,beat:RiteBeat){
 const u=clamp(age/.28),ease=(x:number)=>{const a=clamp(x);return a*a*(3-2*a);};
 const weight=ease(u/.24)*(1-ease((u-.56)/.44));
 const release=ease((u-.16)/.30)*(1-ease((u-.69)/.31));
 const side=beat===0?1:beat===1?-1:0;
 return {weight,release,side,hover:weight*(beat===2?.29:.20),yaw:side*.25*weight,roll:side*.10*weight,
  lean:(beat===2?-.17:.10)*release,staff:beat===2?.82:.48};
}
export function riteNormalLeg(age:number,beat:RiteBeat,side:number){
 const s=riteNormalMotion(age,beat),lead=side===s.side;
 return {weight:s.weight,thigh:beat===2?-.19+side*.12:lead?-.58:.30,
  knee:beat===2?.42+side*.12:lead?.63:.31,ankle:beat===2?-.23:lead?-.17:-.27,
  roll:side*(beat===2?.11:lead?.19:.09)};
}
// The simulation faces the target on each hit, then steers back towards
// travel. Keep that snap out of the hips without touching the attack ray.
// Standstill retains the three authored floating poses. At walking speed
// only the upper body carries their bank and twist.
type StrideInput={angle:number;len:number};
const strideAngle=(delta:number)=>Math.atan2(Math.sin(delta),Math.cos(delta));
const strideWeight=(len:number)=>smoothR((len-.12)/.24);
function stridePose(age:number,pace:number,face:number,offset:number,weight:number){
 const moving=smoothR((pace-.12)/2.08);
 const steer=moving*weight*(1-smoothR((age-.065)/.175));
 return {moving,face:face+steer*offset};
}
export function riteStride(age:number,pace:number,face:number,input:StrideInput){
 return stridePose(age,pace,face,strideAngle(input.angle-face),strideWeight(input.len));
}
// Presentation-only heading memory. It is not part of game/save state and
// cannot steer the committed beam. Sample on simulation ticks rather than
// renders so duplicate/late draws and differing refresh rates are harmless.
type StrideTurn={time:number;face:number;offset:number;weight:number};
const strideTurns=new WeakMap<RiteState,StrideTurn>();
// Reuse gaitFoot's solved joints. Accent the airborne foot only. The
// ankle cancels the extra joint rotations to preserve the foot pitch.
export function riteStrideAccent(lift:number,beat:RiteBeat,side:number,release:number){
 const swing=clamp(lift/.12),lead=beat===0?1:beat===1?-1:0;
 return swing*release*(beat===2?.32:lead===side?.24:.14);
}
// A strafing caster retains their committed world-space target, even as
// the movement integrator turns their lower body toward the stick. The
// torso turns through a bounded, continuous sine arc (avoiding a hard
// left/right flip at 180 degrees); the wrist guide uses the actual target.
// This helper changes neither the real facing nor any game state.
export function riteMovingAim(action:RiteFx,age:number,face:number,x:number,z:number,targetX:number,targetZ:number,moving:number){
 const duration=action==='beam'?.28:action==='red'||action==='blue'?.63:0;
 if(!duration||age<0||age>=duration||moving<=.001||Math.hypot(targetX-x,targetZ-z)<.45)return {weight:0,bearing:face,torso:0,head:0};
 const weight=smoothR(age/.045)*(1-smoothR((age-duration*.67)/(duration*.33)))*clamp(moving/.42);
 const bearing=Math.atan2(targetX-x,targetZ-z),s=Math.sin(bearing-face);
 return {weight,bearing,torso:1.04*Math.tanh(1.7*s)*weight,head:.30*s*weight};
}
export const riteLife=(k:RiteFx)=>k==='domain'?8:k==='prayer'?5:k==='oath'?2.3:k==='chaos'||k==='purity'?1.5:k==='blue'?1.3:.85;
export class RiteState{
  phase:'idle'|'prayer'|'domain'|'finish'='idle'; gauge=0; picks:RiteColor[]=[]; until=0; next=0; holdAt=-1; holdSpent=false; holdOwner:RiteDashInput|null=null; tapAt=-Infinity; tapOwner:RiteDashInput|null=null; lastAction=-10;
  readonly cooldowns=[0,0,0]; action:RiteFx='beam'; origin:Point=[0,0,0]; originAngle=0;
  // One deliberate first domain choice made during the existing .18s
  // opening is retained until its normal selection window. A later
  // choice has a separate, narrow timing buffer; neither changes the gate.
  introChoice:RiteColor|null=null;
  queueIntroChoice(t:number,c:RiteColor){
    if(this.phase!=='domain'||this.picks.length!==0||t>=this.next||this.introChoice!==null)return false;
    this.introChoice=c;return true;
  }
  takeIntroChoice(t:number):RiteColor|null{
    if(this.phase!=='domain'||this.picks.length!==0){this.introChoice=null;return null;}
    if(t<this.next)return null;
    const queued=this.introChoice;this.introChoice=null;return queued;
  }
  // One subsequent physical tap just before the existing selection gate
  // is retained. The first deliberate tap wins; mashing never advances
  // the gate, creates extra choices or changes the shared target.
  queuedChoice:RiteColor|null=null;
  canQueueNextChoice(t:number){
    const limit=this.phase==='domain'?3:this.phase==='prayer'?2:0;
    return this.picks.length>0&&this.picks.length<limit&&this.queuedChoice===null&&
      t<this.next&&t>=this.next-RITE_PICK_BUFFER&&this.next<this.until;
  }
  queueNextChoice(t:number,c:RiteColor){
    if(!this.canQueueNextChoice(t))return false;
    this.queuedChoice=c;return true;
  }
  takeNextChoice(t:number):RiteColor|null{
    const limit=this.phase==='domain'?3:this.phase==='prayer'?2:0;
    if(this.picks.length===0||this.picks.length>=limit||t>=this.until){this.queuedChoice=null;return null;}
    if(t<this.next)return null;
    const queued=this.queuedChoice;this.queuedChoice=null;return queued;
  }
  cancelIntroChoice(){this.introChoice=null;this.queuedChoice=null;}

  basicBeat:RiteBeat=0;
  nextBeam(t:number):RiteBeat{this.basicBeat=this.action==='beam'&&t-this.lastAction<.78?((this.basicBeat+1)%3) as RiteBeat:0;return this.basicBeat;}
  clearBasic(){this.basicBeat=0;this.lastAction=-10;strideTurns.delete(this);}
  beginStride(time:number,face:number,input:StrideInput){
    strideTurns.set(this,{time,face,offset:strideAngle(input.angle-face),weight:strideWeight(input.len)});
  }
  updateStride(time:number,face:number,input:StrideInput,dt:number,stride:number){
    const turn=strideTurns.get(this);
    if(!turn)return;
    if(this.action!=='beam'||time-turn.time>=.28){strideTurns.delete(this);return;}
    // Around double support (stride near k*pi), delay the pivot so a
    // joystick reversal does not teleport the supporting boot sideways.
    const delta=turn.face+turn.offset;
    const max=(8+8*Math.abs(Math.sin(stride)))*dt;
    const steer=input.len>.12?clamp(strideAngle(input.angle-delta),-max,max):0;
    // Keep an unwrapped offset across the opposing-angle seam. Clamp
    // excursion, never recompute atan2 against the new simulated facing.
    turn.offset=clamp(turn.offset+steer-strideAngle(face-turn.face),-Math.PI,Math.PI);
    turn.face=face;
    turn.weight+=(strideWeight(input.len)-turn.weight)*(1-Math.exp(-dt*18));
  }
  movingStride(age:number,pace:number,face:number,input:StrideInput){
    const turn=strideTurns.get(this);
    return turn&&turn.time===this.lastAction
      ?stridePose(age,pace,face,turn.offset-strideAngle(face-turn.face),turn.weight)
      :riteStride(age,pace,face,input);
  }
  yellowAt=-10; yellowAngle=0; yellowDepth=RITE_YELLOW_DISTANCE;
  get yellowMoving(){return this.yellowDepth<RITE_YELLOW_DISTANCE-1e-7;}
  startYellow(t:number,a:number){this.yellowAt=t;this.yellowAngle=a;this.yellowDepth=0;}
  cancelYellow(){this.yellowDepth=RITE_YELLOW_DISTANCE;this.yellowAt=-10;}
  reset(){this.cancelIntroChoice();this.cancelYellow();this.clearBasic();this.phase='idle';this.gauge=0;this.picks=[];this.until=0;this.next=0;this.cancelDash();this.cooldowns.fill(0);this.lastAction=-10;}
  cancelDash(){this.holdAt=-1;this.holdSpent=false;this.holdOwner=null;this.tapAt=-Infinity;this.tapOwner=null;}
  begin(t:number,phase:'prayer'|'domain',origin:Point,angle=0){
    if(this.phase!=='idle'||(phase==='prayer'&&this.gauge<4))return false;
    this.cancelIntroChoice();this.cancelYellow();
    this.phase=phase;this.gauge=0;this.picks=[];this.origin=[...origin];this.originAngle=angle;this.until=t+(phase==='domain'?8:5);this.next=t+.18;return true;
  }
  accumulate(n:number){this.gauge=Math.min(4,this.gauge+n);}
  pick(t:number,c:RiteColor):RiteEffect|undefined{
    if(t<this.next||this.phase==='finish')return;
    if(this.phase==='idle'){if(t<this.cooldowns[c])return;this.cooldowns[c]=t+1.15;this.next=t+.24;this.accumulate(1);return {type:(['red','yellow','blue'] as const)[c],strength:1,color:c};}
    if(this.picks.length>=(this.phase==='domain'?3:2))return;
    this.picks.push(c);this.next=t+.30;return {type:'ripple',strength:this.picks.length,color:c,...(this.phase==='domain'?{domainChoice:true}:{})};
  }
  resolve(t:number):RiteEffect|undefined{
    if(this.phase==='finish'){if(t>=this.until){this.phase='idle';this.picks=[];}return;}
    if(this.phase==='idle')return;
    const complete=this.picks.length>=(this.phase==='domain'?3:2);
    if((!complete||t<this.next)&&t<this.until)return;
    const phase=this.phase,n=this.picks.length,same=n===2&&this.picks[0]===this.picks[1];
    this.cancelIntroChoice();this.phase='finish';this.until=t+1.2;this.next=this.until;
    return {type:phase==='domain'?'oath':same?'purity':'chaos',strength:n};
  }
}
type FxEvent={x:number;y:number;z:number;angle:number;id:number;rite:RiteEffect;flightRise?:number;flightLength?:number};
const point=(e:FxEvent,l:number,y:number,f:number):Point=>[e.x+Math.cos(e.angle)*l+Math.sin(e.angle)*f,e.y+y+(e.flightRise??0)*clamp(f/(e.flightLength??1)),e.z-Math.sin(e.angle)*l+Math.cos(e.angle)*f];
// Mode-6 ribbons have no vertex displacement. A convex hull of these
// actual generator points, expanded by their maximum halo offset, cannot
// contribute a fragment when every point is outside the same clip plane.
// Keep an extra world-space guard for float32 rounding.
export function riteHullVisible(clip:ClipFrustum|undefined,points:readonly Point[],radius=0){
 if(!clip?.length)return true;
 const pad=radius+.05;
 for(const [x,y,z,w] of clip){
  const limit=-pad*(Math.abs(x)+Math.abs(y)+Math.abs(z));
  let outside=true;
  for(const p of points){if(!(w+x*p[0]+y*p[1]+z*p[2]<limit)){outside=false;break;}}
  if(outside)return false;
 }
 return true;
}
function ring(m:Mesh,e:FxEvent,r:number,y:number,w:number,a:number,c:number,n=48,clip?:ClipFrustum){
  for(let i=0;i<n;i++){const x=i*TAU/n,z=(i+1)*TAU/n,A=point(e,r*Math.cos(x),y,r*Math.sin(x)),B=point(e,r*Math.cos(z),y,r*Math.sin(z));
    if(!clip||riteHullVisible(clip,[A,B],w*2.1))ray(m,A,B,w,w,a,a,c,0xfff7df,2.1);}
}
function feather(m:Mesh,e:FxEvent,l:number,y:number,f:number,q:number,s:number,c:number,a:number){
  const at=(u:number,v:number)=>point(e,l+Math.cos(q)*u-Math.sin(q)*v,y+v*.45,f+Math.sin(q)*u+Math.cos(q)*v);
  const A=at(-s*.5,0),B=at(s*.5,0),C=at(0,s*.19),D=at(-s*.1,-s*.19);
  for(const p of [A,C,B,B,D,A])m.vertex(p,c,a);
  ray(m,A,B,.02*s,.004,a,a*.5,c,0xfff8ee,2.5);
}
// World-space luminous trajectories, inspired by the uploaded visual sequence.
// These authored curves are decorative: no change to committed damage timing or geometry.
const ivory=0xfffdf5, paleGold=0xffe6aa;
const smoothR=(x:number)=>{const u=clamp(x);return u*u*(3-2*u);};
const beat=(age:number,start:number,life:number)=>smoothR((age-start)/.045)*(1-smoothR((age-start-life*.35)/(life*.65)));
export function riteProjectile(age:number,side:number,len:number){
 const start=side<0?.035:.09,t=clamp((age-start)/.29),head=.35+len*(1-(1-t)**2);
 return {head,tail:Math.max(0,head-(1.4+len*.28)*(1-smoothR((t-.75)/.25)*.35)),alpha:beat(age,start,.60)};
}
function trajectory(m:Mesh,e:FxEvent,node:(q:number)=>Point,start:number,end:number,w:number,a:number,c:number,segments=12,clip?:ClipFrustum){
 if(a<.003||end<=start)return;
 for(let j=0;j<segments;j++){
   const q=j/segments,v=(j+1)/segments,aa=a*Math.sin(Math.PI*q*.93),ab=a*Math.sin(Math.PI*v*.93);
   const A=node(start+(end-start)*q),B=node(start+(end-start)*v);
   if(!clip||riteHullVisible(clip,[A,B],w*3))ray(m,A,B,w*(.18+.82*q),w*(.18+.82*v),aa,ab,c,ivory,3);
 }
}
function needle(m:Mesh,e:FxEvent,side:number,age:number,len:number,width:number,color:number){
 const {head,tail,alpha}=riteProjectile(age,side,len);
 trajectory(m,e,f=>point(e,side*(.66-.48*clamp(f/len)),1.28+.32*Math.sin(clamp(f/len)*Math.PI)-.12*f/len,f),tail,head,width,alpha,color,10);
 const y=1.28+.32*Math.sin(clamp(head/len)*Math.PI)-.12*head/len,l=side*(.66-.48*clamp(head/len));
 feather(m,e,l,y,head,side*.18,.35,color,alpha*.85);
}
// A distinct near-synchronous twin normal release. Both projectile heads
// move through world space toward the already captured target, while the
// tapered tails retain a readable white-gold bolt silhouette at range.
export function riteTwinBeamCue(age:number,side:number,len:number){
 const start=side<0?.025:.043,u=clamp((age-start)/.23);
 const head=.30+Math.max(0,len-.30)*(1-(1-u)**1.85);
 const keep=clamp((age-start-.19)/.29),tail=Math.max(.15,head-(1.85+len*.48)*(1-.69*smoothR(keep)));
 return {head,tail,alpha:beat(age,start,.54),u};
}
// First normal beat: two luminous lances, with a bright forward body
// narrowing into a translucent tail. The folded cross-section remains
// readable from a side or high camera without adding a separate glow pass.
export function riteTwinLanceProfile(q:number,alpha:number){
 const u=clamp(q),spread=(.035+.255*u**1.5)*(.35+.65*clamp(alpha));
 return {spread,core:spread*(.24+.16*u),power:clamp(alpha)*Math.sin(Math.PI*u*.68)**.70};
}
function twinBolt(m:Mesh,e:FxEvent,side:number,age:number,len:number){
 const b=riteTwinBeamCue(age,side,len);if(b.alpha<.003||b.head<=b.tail)return;
 const node=(f:number):Point=>{
  const u=clamp(f/len),l=side*(.66-.48*u);
  return point(e,l,1.27+.21*Math.sin(Math.PI*u)-.12*u,f);
 };
 // A luminous broad ribbon and its fine central ridge share the exact
 // moving world-space path. The soft side faces never create a new hit.
 const n=8;
 for(let i=0;i<n;i++){
  const q=i/n,v=(i+1)/n,f=b.tail+(b.head-b.tail)*q,g=b.tail+(b.head-b.tail)*v;
  const x=riteTwinLanceProfile(q,b.alpha),y=riteTwinLanceProfile(v,b.alpha),A=node(f),B=node(g);
  for(const axis of [0,1])for(const sign of [-1,1]){
   const offset=(p:Point,w:number):Point=>axis===0?[p[0]+Math.cos(e.angle)*w*sign,p[1],p[2]-Math.sin(e.angle)*w*sign]:[p[0],p[1]+w*sign*.84,p[2]];
   const C=offset(A,x.core),D=offset(B,y.core),E=offset(A,x.spread),F=offset(B,y.spread);
   m.vertex(A,ivory,x.power);m.vertex(B,ivory,y.power);m.vertex(D,paleGold,y.power*.72);
   m.vertex(D,paleGold,y.power*.72);m.vertex(C,paleGold,x.power*.72);m.vertex(A,ivory,x.power);
   m.vertex(C,paleGold,x.power*.72);m.vertex(D,paleGold,y.power*.72);m.vertex(F,paleGold,0);
   m.vertex(F,paleGold,0);m.vertex(E,paleGold,0);m.vertex(C,paleGold,x.power*.72);
  }
 }
 const h=node(b.head),u=clamp(b.head/len),l=side*(.66-.48*u);
 feather(m,e,l,h[1]-e.y-(e.flightRise??0)*clamp(b.head/(e.flightLength??1)),b.head,side*.18,.42,ivory,b.alpha*.90);
}
// The second normal strike braids two flights rather than painting a
// single same-height crossing. Both begin/end on the original lane;
// between those points one passes above the other in world space.
export function riteCrossFlightPoint(u:number,side:number){
 const q=clamp(u),arch=Math.sin(Math.PI*q);
 return {l:side*(.67-1.42*Math.sin(q*Math.PI*.72)),y:1.28+.44*arch-q*.10+side*.36*arch,twist:side*(.35+q*Math.PI*1.12)};
}
function crossBolt(m:Mesh,e:FxEvent,side:number,age:number,len:number){
 const {head,tail,alpha}=riteProjectile(age,-side,len);if(alpha<.003||head<=tail)return;
 const node=(f:number,w=0):Point=>{
  const p=riteCrossFlightPoint(f/len,side);
  return point(e,p.l+w*Math.cos(p.twist),p.y+w*Math.sin(p.twist),f);
 };
 // Twisted translucent gold-white sides retain the bright travelling
 // ridge from above, behind and the side, without an additional draw.
 const n=8;
 for(let i=0;i<n;i++){
  const q=i/n,v=(i+1)/n,f=tail+(head-tail)*q,g=tail+(head-tail)*v;
  const edge=(x:number)=>.20*Math.sin(Math.PI*x*.85)*(.42+.58*alpha);
  const a=alpha*Math.sin(Math.PI*q*.93),b=alpha*Math.sin(Math.PI*v*.93),A=node(f),B=node(g);
  for(const sign of [-1,1]){
   const C=node(f,sign*edge(q)),D=node(g,sign*edge(v));
   m.vertex(A,ivory,a*.73);m.vertex(B,ivory,b*.73);m.vertex(D,paleGold,0);
   m.vertex(D,paleGold,0);m.vertex(C,paleGold,0);m.vertex(A,ivory,a*.73);
  }
  ray(m,A,B,.025+.046*q,.025+.046*v,a,b,paleGold,ivory,3);
 }
 const p=riteCrossFlightPoint(head/len,side);
 feather(m,e,p.l,p.y,head,side*.26,.33,paleGold,alpha*.8);
}
// All three normal beats retain an independently positioned, very brief
// glint at the fixed point of contact. The actual damage remains the
// original once-only game event, not the age of this decorative flash.
export function riteNormalContactCue(age:number,beatIndex:RiteBeat){
 const start=beatIndex===0?.19:beatIndex===1?.26:.27;
 return beat(age,start,.19);
}
// Give every committed shot a recognizable contact silhouette, rather
// than an identical tiny glint. Four rays per beat reuse the previous
// flare's geometry budget and exact lifetime at the fixed enemy anchor.
export function riteNormalContactShape(age:number,beatIndex:RiteBeat){
 const alpha=riteNormalContactCue(age,beatIndex),start=beatIndex===0?.19:beatIndex===1?.26:.27;
 const u=clamp((age-start)/.19),spread=.56+.44*smoothR(u/.7);
 return {alpha,spread,horizontal:beatIndex===0?.49:beatIndex===1?.59:.77,vertical:beatIndex===0?.43:beatIndex===1?.51:.24};
}
function normalContact(m:Mesh,e:FxEvent,age:number,len:number,beatIndex:RiteBeat){
 const {alpha:a,spread,horizontal:h,vertical:v}=riteNormalContactShape(age,beatIndex);if(a<.003)return;
 // Surface flash rather than a glow buried inside the enemy. Its offset
 // is along the incoming lane only and never follows a moving creature;
 // the committed enemy centre continues to own the actual hit/damage.
 const surface=Math.min(.57,(len+.35)*.75);
 const at=(l:number,y:number,f=0)=>point(e,l,1.16+y,len+.35-surface+f);
 const glow=(x:number,y:number,dx:number,dy:number,w:number)=>ray(m,at(x,y),at(x+dx*spread,y+dy*spread),w,.001,a*.87,0,paleGold,ivory,3.2);
 if(beatIndex===0){
  // The paired bolts end in separate pointed gold-white stars, rather
  // than fusing before arrival. Each stays just beside the enemy centre.
  for(const side of [-1,1]){
   glow(side*.17,side*.075,side*h*.60,v,.037);
   glow(side*.17,side*.075,-side*h*.42,-v*.74,.029);
  }
 }else if(beatIndex===1){
  // Crossed travelling paths resolve into a crisp diagonal X.
  for(const side of [-1,1])for(const up of [-1,1])glow(0,0,side*h,up*v,.037);
 }else{
  // The final broad pressure crescent leaves a wider horizontal flash
  // with a short upright core, independently of the avatar's position.
  for(const side of [-1,1]){glow(0,0,side*h,0,.052);glow(0,0,side*.12,side*v,.032);}
 }
}
// The same committed damage lane, three authored releases rather than one
// repeated beam. Companion needles first, mirrored crossing paths second,
// then a central crescent that resolves into a narrow travelling point.
function normalBeams(m:Mesh,e:FxEvent,age:number,beatIndex:RiteBeat,len=6){
 normalContact(m,e,age,len,beatIndex);
 if(beatIndex===0){
   for(const side of [-1,1])twinBolt(m,e,side,age,len);
   return;
 }
 if(beatIndex===1){
   for(const side of [-1,1])crossBolt(m,e,side,age,len);
   return;
 }
 const open=beat(age,.025,.59),f=.55+(len-.55)*smoothR(age/.33);
 // The third release is a paired, broad pressure crescent rather than
 // two equally thin trailing wires. Both wings follow the existing
 // travelling point and converge towards its committed distant contact.
 if(open>.003)for(const side of [-1,1]){
  const n=8;
  const node=(q:number,w=0):Point=>{
   const bulge=Math.sin(Math.PI*q),theta=q*Math.PI*.70;
   return point(e,side*(.10+.81*Math.sin(theta)+w*bulge),
    1.25+.35*bulge+w*.24*bulge,Math.max(0,f-.95*(1-q)-w*.25*bulge));
  };
  for(let i=0;i<n;i++){
   const q=i/n,v=(i+1)/n,a=open*Math.sin(Math.PI*q)**.62,b=open*Math.sin(Math.PI*v)**.62;
   const A=node(q),B=node(v),C=node(q,.49),D=node(v,.49);
   m.vertex(A,ivory,a*.82);m.vertex(B,ivory,b*.82);m.vertex(D,paleGold,0);
   m.vertex(D,paleGold,0);m.vertex(C,paleGold,0);m.vertex(A,ivory,a*.82);
   const E=node(q,-.22),F=node(v,-.22);
   m.vertex(A,ivory,a*.82);m.vertex(B,ivory,b*.82);m.vertex(F,paleGold,0);
   m.vertex(F,paleGold,0);m.vertex(E,paleGold,0);m.vertex(A,ivory,a*.82);
   ray(m,A,B,.034+.052*Math.sin(Math.PI*q),.034+.052*Math.sin(Math.PI*v),a,b,paleGold,ivory,2.4);
  }
 }
 const {head,tail,alpha}=riteProjectile(age,1,len);
 trajectory(m,e,d=>point(e,0,1.30+.13*Math.sin(d/len*Math.PI),d),tail,head,.095,alpha,paleGold,12);
 feather(m,e,0,1.32,head,0,.52,ivory,alpha);
}
// Two rotating swept, filled crescents build a coherent low disc at the
// committed target. The far end of the cast remains independent of Yuki.
// A short upward release and receding ripple resolve the silhouette;
// the single real damage event and previous .85s effect limit stay intact.
export function riteRedCue(age:number){
 const spread=smoothR((age-.075)/.21),fade=1-smoothR((age-.48)/.33);
 const disc=smoothR((age-.06)/.13)*fade;
 const column=beat(age,.43,.34),ripple=beat(age,.49,.30);
 const lift=smoothR((age-.13)/.20)*(1-smoothR((age-.49)/.29));
 return {spread,disc,column,ripple,lift};
}
// A local casting gesture: gather the disc above a poised stance, then
// bow with the staff lowered when its remotely anchored pillar releases.
// This is an ornamental body pose; no physical flight or aim change.
export function riteRedGesture(age:number,still=1){
 const weight=smoothR(age/.10)*(1-smoothR((age-.62)/.20))*clamp(still);
 const raise=smoothR((age-.025)/.13)*(1-smoothR((age-.37)/.14));
 const bow=smoothR((age-.37)/.17)*(1-smoothR((age-.62)/.20));
 return {weight,raise,bow,hover:weight*(.22*raise-.14*bow),lean:-.14*raise+.39*bow,
  yaw:weight*(.15*raise-.10*bow),roll:weight*(.075*raise-.09*bow),
  head:weight*(-.16*raise+.23*bow)};
}
export function riteRedLeg(age:number,side:number,still=1){
 const p=riteRedGesture(age,still),lead=side===1;
 return {weight:p.weight,thigh:lead?-.28-.19*p.bow:.21+.20*p.bow,
  knee:lead?.24+.55*p.bow:.49+.23*p.bow,ankle:lead?-.17-.07*p.bow:-.20,
  roll:side*(.06+.05*p.bow)};
}
// Two tall folded wind ribbons emerge from opposite sides of the
// existing Red disc and sweep across its volume before the final column.
// They share the target anchor, not the avatar, and fade with the disc.
export function riteRedRibbonCue(age:number){
 return {lift:smoothR((age-.11)/.24),alpha:beat(age,.08,.54)};
}
function redRibbon(m:Mesh,e:FxEvent,age:number,side:number,r:number){
 const s=riteRedRibbonCue(age);if(s.alpha<.003)return;
 const from=side*Math.PI+age*5.2,span=Math.PI*1.17;
 const node=(q:number,w:number):Point=>{
  const th=from+span*q,bulge=Math.sin(Math.PI*q),rr=r*(.69+.07*Math.cos(Math.PI*q))+w*(.18+.23*bulge);
  return point(e,rr*Math.cos(th),.37+(1.15+1.70*s.lift)*bulge+w*.24*bulge,4.6+rr*Math.sin(th));
 };
 for(let i=0;i<11;i++){
  const q=i/11,v=(i+1)/11,A=node(q,0),B=node(v,0),a=s.alpha*Math.sin(Math.PI*q)**.66,b=s.alpha*Math.sin(Math.PI*v)**.66;
  for(const sign of [-1,1]){
   const C=node(v,sign),D=node(q,sign);
   m.vertex(A,ivory,a*.73);m.vertex(B,ivory,b*.73);m.vertex(C,paleGold,0);
   m.vertex(C,paleGold,0);m.vertex(D,paleGold,0);m.vertex(A,ivory,a*.73);
  }
  ray(m,A,B,.025+.018*q,.025+.018*v,a*.65,b*.65,paleGold,ivory,2.4);
 }
}
// Compact upward burst following the rotating disc. The centre leads
// four narrower plumes; their tapered folded surfaces turn an isolated
// set of spokes into one short eruption, not the sustained Purity rain.
export function riteRedEruptionCue(age:number,k:number){
 const delay=k===0?0:.012+.009*(k%2),rise=smoothR((age-.43-delay)/.115),end=smoothR((age-.61)/.16);
 const alpha=riteRedCue(age).column;
 return {rise,end,alpha:alpha*smoothR((age-.43-delay)/.055),height:(k===0?3.35:2.65+.23*(k%2))*rise*(1-.26*end)};
}
function redEruption(m:Mesh,e:FxEvent,age:number){
 for(let k=0;k<5;k++){
  const cue=riteRedEruptionCue(age,k);if(cue.alpha<.003||cue.rise<.001)continue;
  const theta=(k-1)*TAU/4+age*2,rad=k===0?0:.82+.15*(k%2),l=rad*Math.cos(theta),f=4.6+rad*Math.sin(theta);
  const base=(k===0?.68:.37)*(1+.22*cue.end);
  const node=(q:number,side:number,axis:number):Point=>{
   const a=theta+axis*Math.PI*.5+.28*q;
   const width=base*(1-.83*q)*(.76+.24*Math.sin(Math.PI*q));
   const drift=.22*q*cue.rise;
   return point(e,l+drift*Math.cos(theta)+side*width*Math.cos(a),.19+cue.height*q,f+drift*Math.sin(theta)+side*width*Math.sin(a));
  };
  const power=(q:number)=>cue.alpha*(.84+.16*Math.sin(Math.PI*q))*(1-.90*q*q);
  for(let j=0;j<3;j++){
   const q=j/3,v=(j+1)/3,a=power(q),b=power(v);
   for(const axis of [0,1])for(const side of [-1,1]){
    const A=node(q,0,axis),B=node(v,0,axis),C=node(v,side,axis),D=node(q,side,axis);
    m.vertex(A,ivory,a);m.vertex(B,0xfffaf0,b);m.vertex(C,paleGold,0);
    m.vertex(C,paleGold,0);m.vertex(D,paleGold,0);m.vertex(A,ivory,a);
   }
  }
 }
}
// The last pressure wave follows the old expanding radius exactly. A
// folded, low white crest and warm translucent wake convey the outward
// release in the reference instead of leaving a narrow static outline.
export function riteRedWakeCue(age:number){
 const progress=smoothR((age-.49)/.24),alpha=riteRedCue(age).ripple*.8;
 return {radius:1.55+1.34*progress,alpha,width:.23+.38*progress,lift:.30*(1-.45*progress)};
}
function redPressureWake(m:Mesh,e:FxEvent,age:number){
 const s=riteRedWakeCue(age);if(s.alpha<.003)return;
 const wave={...e,x:e.x+4.6*Math.sin(e.angle),z:e.z+4.6*Math.cos(e.angle)};
 const n=32;
 const node=(t:number,q:number):Point=>{
  const ridge=.68+.32*Math.sin(t*5-age*6)**2;
  const rr=s.radius+(q-1)*s.width;
  return point(wave,rr*Math.cos(t),.16+s.lift*ridge*Math.sin(q*Math.PI*.85),rr*Math.sin(t));
 };
 for(let j=0;j<n;j++){
  const t=j*TAU/n,u=(j+1)*TAU/n;
  const strip=(a:number,b:number,A:number,B:number,c:number,d:number)=>{
   const P=node(t,a),Q=node(u,a),R=node(u,b),S=node(t,b);
   m.vertex(P,c,s.alpha*A);m.vertex(Q,c,s.alpha*A);m.vertex(R,d,s.alpha*B);
   m.vertex(R,d,s.alpha*B);m.vertex(S,d,s.alpha*B);m.vertex(P,c,s.alpha*A);
  };
  strip(0,.64,0,.58,0xffd0a6,paleGold);
  strip(.64,.88,.58,.96,paleGold,ivory);
  strip(.88,1,.96,0,ivory,paleGold);
 }
}
function wheel(m:Mesh,e:FxEvent,age:number){
 const s=riteRedCue(age),r=.56+2.35*s.spread;
 if(s.disc>.003){
  for(const side of [0,1]){
   const from=age*8+side*Math.PI,span=Math.PI*1.14;
   const section=(q:number,w:number):Point=>{
    const th=from+span*q,wide=(.12+.78*Math.sin(q*Math.PI)**.72)*s.spread;
    const rr=r-wide*w+(.12*Math.sin(q*TAU));
    return point(e,rr*Math.cos(th),.26+.26*Math.sin(q*Math.PI)+w*.07,4.6+rr*Math.sin(th));
   };
   for(let i=0;i<30;i++){
    const q=i/30,v=(i+1)/30;
    const aq=s.disc*Math.sin(Math.PI*q)**.62,av=s.disc*Math.sin(Math.PI*v)**.62;
    const strip=(a:number,b:number,A:number,B:number,col1:number,col2:number)=>{
     m.vertex(section(q,a),col1,aq*A);m.vertex(section(v,a),col1,av*A);m.vertex(section(v,b),col2,av*B);
     m.vertex(section(v,b),col2,av*B);m.vertex(section(q,b),col2,aq*B);m.vertex(section(q,a),col1,aq*A);
    };
    strip(-.11,.16,.01,.88,paleGold,ivory);
    strip(.16,.66,.88,.34,ivory,0xffd0a6);
    strip(.66,1.22,.34,0,0xffd0a6,ivory);
   }
   // The old flat outline is replaced by a raised, translucent ribbon.
   redRibbon(m,e,age,side,r);
  }
  for(let i=0;i<8;i++){
   const t=i*TAU/8-age*6,rr=r*(.91+.04*Math.sin(i));
   feather(m,e,rr*Math.cos(t),.67+.34*Math.sin(t*2),4.6+rr*Math.sin(t),t+Math.PI*.5,.34+.12*Math.sin(i),ivory,s.disc*.60);
  }
 }
 // Local vertical light breaks through the rotating disc, then the
 // final ring fades outward at ground level. Neither follows movement.
 if(s.column>.003){
  redEruption(m,e,age);
  flare(m,point(e,0,.49,4.6),[Math.cos(e.angle),0,-Math.sin(e.angle)],1.0,s.column*.8,paleGold,ivory,1.8);
 }
 if(s.ripple>.003)redPressureWake(m,e,age);
}
// A travelling crown of feather lights opens around the committed
// target and streams out along folded orbital arcs, then gathers into
// a short inward spiral. This local sequence
// is independent of the caster's joystick direction and collision motion.
export function riteYellowCrownCue(age:number,k:number){
 const start=.17+.019*(k%3),u=clamp((age-start)/.36),a=beat(age,start,.58);
 const openRadius=.72+1.79*smoothR(u/.68),close=smoothR((age-.46-.008*(k%3))/.21);
 return {u,a,close,radius:openRadius+( .82-openRadius)*close,theta:k*TAU/6+1.44*u+1.16*close,
  height:.74+.69*Math.sin(Math.PI*u)+.27*(k%2)+.55*close};
}
function featherCrown(m:Mesh,e:FxEvent,age:number){
 for(let k=0;k<6;k++){
  const s=riteYellowCrownCue(age,k);if(s.a<.004)continue;
  // During expansion the tail folds inward. On the returning spiral
  // it lags outward, so six moving tips read as a coherent gathering.
  const node=(q:number,w=0):Point=>{
   const th=s.theta-(.98+.56*s.close)*(1-q),open=s.radius*(.58+.42*q),lag=s.radius+(2.51-s.radius)*.90*(1-q),spread=open+(lag-open)*s.close+w;
   return point(e,spread*Math.cos(th),s.height+.38*Math.sin(q*Math.PI)-.25*(1-q),spread*Math.sin(th));
  };
  const n=8;
  for(let i=0;i<n;i++){
   const q=i/n,v=(i+1)/n,alpha=s.a*Math.sin(Math.PI*q*.65),beta=s.a*Math.sin(Math.PI*v*.65);
   const a=node(q),b=node(v),A=node(q,-.22*q),B=node(v,-.22*v);
   m.vertex(a,ivory,alpha*.8);m.vertex(b,ivory,beta*.8);m.vertex(B,paleGold,0);
   m.vertex(B,paleGold,0);m.vertex(A,paleGold,0);m.vertex(a,ivory,alpha*.8);
   ray(m,a,b,.018+.022*q,.018+.022*v,alpha*.64,beta*.64,paleGold,ivory,2.4);
  }
  // Compact four-point white flare; no huge camera-facing overlay.
  const h=node(1),axis=[Math.cos(e.angle),0,-Math.sin(e.angle)] as Point;
  feather(m,e,s.radius*Math.cos(s.theta),s.height,s.radius*Math.sin(s.theta),s.theta+.8,.37,ivory,s.a*.93);
  for(const sign of [-1,1]){
   const r=.34+.14*s.a+.16*s.close;
   ray(m,h,[h[0]+axis[0]*r*sign,h[1],h[2]+axis[2]*r*sign],.048,.001,s.a*.91,0,paleGold,ivory,3.8);
   ray(m,h,[h[0],h[1]+r*.78*sign,h[2]],.036,.001,s.a*.91,0,ivory,ivory,3.5);
  }
 }
}
// Local Yellow's swept wind follows the committed caster travel, rather
// than the remote target's angle or elevation. The same wake envelope
// drives two visibly folded surfaces instead of two thin nested wires.
export function riteYellowWakeCue(age:number){
 const reached=riteYellowDistance(age)/RITE_YELLOW_DISTANCE,sweep=clamp(age/.42);
 const end=Math.min(1,reached+.20*sweep),start=Math.max(0,end-.84);
 return {start,end,alpha:beat(age,.015,.69)};
}
function yellowWingWake(m:Mesh,e:FxEvent,age:number,side:number){
 const {start,end,alpha}=riteYellowWakeCue(age);if(alpha*.82<.003||end<=start)return;
 const node=(q:number,w=0):Point=>{
  const bulge=Math.sin(Math.PI*q*.87),width=.58*Math.sin(Math.PI*q*.92);
  return point(e,side*(.35+1.62*bulge+w*width),
   .72+1.12*Math.sin(Math.PI*q)+w*.38*width,
   RITE_YELLOW_DISTANCE*q-.18-.27*Math.abs(w)*width);
 };
 // A white inner edge and two pale-gold tapered folds make the wake
 // readable from above and beside the path, without extra particles.
 const n=10;
 for(let i=0;i<n;i++){
  const u=i/n,v=(i+1)/n,q=start+(end-start)*u,r=start+(end-start)*v;
  const a=alpha*Math.sin(Math.PI*u*.93),b=alpha*Math.sin(Math.PI*v*.93),A=node(q),B=node(r);
  for(const fold of [-.62,1]){
   const C=node(q,fold),D=node(r,fold);
   m.vertex(A,ivory,a*.79);m.vertex(B,ivory,b*.79);m.vertex(D,paleGold,0);
   m.vertex(D,paleGold,0);m.vertex(C,paleGold,0);m.vertex(A,ivory,a*.79);
  }
  ray(m,A,B,.055+.026*u,.055+.026*v,a*.82,b*.82,paleGold,ivory,2.7);
 }
}
// A feather's luminous midrib travels along its original committed
// path. The folded, asymmetric vanes become visible during the delivery,
// then taper to the same point ahead of the independent target crown.
export function riteYellowDeliveryVane(q:number,shift:number,side:number,w:number):Point{
 const u=clamp(q),bell=Math.sin(Math.PI*u)**.75;
 return [side*w*(.22+.12*shift)*bell,.13*w*bell,0];
}
function yellowDelivery(m:Mesh,e:FxEvent,node:(q:number)=>Point,start:number,end:number,alpha:number,shift:number,side:number){
 if(alpha<.055||end-start<.045){
  trajectory(m,e,node,start,end,.048+.02*shift,alpha,ivory,7);
  return;
 }
 const at=(u:number,w:number):Point=>{
  const p=node(start+(end-start)*u),v=riteYellowDeliveryVane(u,shift,side,w);
  return [p[0]+Math.cos(e.angle)*v[0],p[1]+v[1],p[2]-Math.sin(e.angle)*v[0]];
 };
 const power=(u:number)=>alpha*Math.sin(Math.PI*u*.93);
 for(let j=0;j<6;j++){
  const q=j/6,v=(j+1)/6,A=at(q,0),B=at(v,0),a=power(q),b=power(v);
  for(const w of [-.70,1]){
   const C=at(v,w),D=at(q,w);
   m.vertex(A,ivory,a*.95);m.vertex(B,ivory,b*.95);m.vertex(C,paleGold,0);
   m.vertex(C,paleGold,0);m.vertex(D,paleGold,0);m.vertex(A,ivory,a*.95);
  }
 }
 for(let j=0;j<4;j++){
  const q=j/4,v=(j+1)/4;
  ray(m,at(q,0),at(v,0),.026+.026*q,.026+.026*v,power(q)*.9,power(v)*.9,paleGold,ivory,2.4);
 }
}
function sweptFeathers(m:Mesh,e:FxEvent,age:number,reachTarget?:number,travelAngle=e.angle,target?:Point){
 const move={...e,angle:travelAngle,flightRise:0};
 for(const side of [-1,1])yellowWingWake(m,move,age,side);
 // Short fanned delivery paths remain visible, then open into the local
 // crown. Fewer samples free the original budget for that second beat.
 for(let i=0;i<8;i++){
   const side=i%2?1:-1,start=.025+Math.floor(i/2)*.025,u=clamp((age-start)/.32),a=beat(age,start,.44);
   const shift=(i%4)/3,reach=reachTarget===undefined?3.0+shift*2.9:Math.max(.3,reachTarget+(shift-.5)*1.5);
   const node=(q:number)=>point(e,side*(.20+(.65+shift*1.72)*Math.sin(q*Math.PI*.86)),1.02+.88*Math.sin(q*Math.PI)+.32*shift,reach*q);
   yellowDelivery(m,e,node,Math.max(0,u-.42),u,a,shift,side);
   const h=node(u),l=(h[0]-e.x)*Math.cos(e.angle)-(h[2]-e.z)*Math.sin(e.angle),f=(h[0]-e.x)*Math.sin(e.angle)+(h[2]-e.z)*Math.cos(e.angle);
   feather(m,e,l,h[1]-e.y-(e.flightRise??0)*clamp(f/(e.flightLength??1)),f,side*(.4+u*.88),.36+shift*.30,ivory,a*.9);
 }
 const p=target??point(e,0,0,4.6);
 featherCrown(m,{...e,x:p[0],y:p[1],z:p[2],flightRise:0},age);
}
// A localized energy curtain, not a physical cage or world-wide grid.
// The full rectangle is centered on the exact committed target by drawRite.
export function riteFieldCue(age:number){
 const rise=smoothR((age-.025)/.16),fade=1-smoothR((age-.72)/.52);
 const weave=smoothR((age-.12)/.20)*fade,burst=beat(age,.20,.53);
 const sweep=smoothR((age-.09)/.46),pose=smoothR(age/.12)*(1-smoothR((age-.27)/.43));
 return {rise,fade,weave,burst,sweep,pose};
}
// Blue invokes a brief two-stage gesture rather than the generic
// grounded cast: lift the staff, then sweep and direct the free palm
// outwards as the pressure front travels across its remote rectangle.
// This is a visual rig only and fades back to the exact neutral pose.
export function riteFieldGesture(age:number,still=1){
 const weight=riteFieldCue(age).pose*clamp(still);
 const sweep=smoothR((age-.16)/.23)*(1-smoothR((age-.48)/.22));
 const gather=smoothR(age/.12)*(1-smoothR((age-.12)/.22));
 return {weight,sweep,gather,hover:weight*(.17+.09*gather),lean:-.12*gather+.09*sweep,
  yaw:weight*(-.21*gather+.24*sweep),roll:weight*(.095*gather-.09*sweep),
  head:weight*(-.12*gather+.10*sweep)};
}
export function riteFieldLeg(age:number,side:number,still=1){
 const p=riteFieldGesture(age,still),lead=side===1;
 return {weight:p.weight,thigh:lead?-.20-.12*p.gather:.21+.10*p.gather,
  knee:lead?.21-.06*p.sweep:.42+.17*p.gather,ankle:lead?-.13:-.22,
  roll:side*(.04+.04*p.sweep)};
}
// A short moving gold-white pressure front lights the already-formed
// field from inside, followed by divergent traces. Unlike the static
// perimeter it is a translucent curved sheet, not another grid layer.
export function riteFieldBlastCue(age:number){
 return {travel:smoothR((age-.19)/.34),crest:beat(age,.18,.51),spray:beat(age,.23,.47)};
}
export function riteFieldFanCue(age:number){
 const travel=smoothR((age-.23)/.25);
 return {travel,head:.32+.68*travel};
}
function fieldBlast(m:Mesh,e:FxEvent,age:number,lo:number,hi:number,w:number,h:number){
 const s=riteFieldBlastCue(age);if(Math.max(s.crest,s.spray)<.003)return;
 const f=lo+(hi-lo)*s.travel;
 const curve=(q:number,edge:number):Point=>{
  const l=(2*q-1)*w,arch=Math.sin(Math.PI*q);
  return point(e,l,.24+(.87*h)*arch+edge*.20*arch,clamp(f+.47*arch+edge*.65,lo,hi));
 };
 for(let i=0;i<8;i++){
  const q=i/8,v=(i+1)/8,A=curve(q,0),B=curve(v,0);
  const a=s.crest*(.55+.45*Math.sin(Math.PI*q)),b=s.crest*(.55+.45*Math.sin(Math.PI*v));
  for(const side of [-1,1]){
   const C=curve(v,side),D=curve(q,side);
   m.vertex(A,ivory,a*.73);m.vertex(B,ivory,b*.73);m.vertex(C,0xffbd76,0);
   m.vertex(C,0xffbd76,0);m.vertex(D,0xffbd76,0);m.vertex(A,ivory,a*.73);
  }
  ray(m,A,B,.069,.069,a*.88,b*.88,paleGold,ivory,3.8);
 }
 // The field's central pressure front now folds into a broad pair of
 // outward-swept fans, rather than eight disconnected short streaks.
 // Their tips stay inside the old lateral visual extent; no extra hit.
 if(s.spray*.79>=.003){
  const cue=riteFieldFanCue(age),extent=w+.55*s.travel;
  for(const side of [-1,1]){
   const node=(q:number,edge:number):Point=>{
    const span=Math.sin(Math.PI*q)**.72,advance=cue.head*q;
    const l=side*(w*.14+(extent-w*.14)*advance);
    const y=.32+.66*span*(1-.46*cue.travel)+edge*.24*span;
    const z=clamp(f-.26-.63*advance+edge*(.75+.39*cue.travel)*span,lo,hi);
    return point(e,l,y,z);
   };
   const alpha=(q:number)=>s.spray*(.35+.65*Math.sin(Math.PI*q)**.65)*(1-q*.48);
   for(let j=0;j<6;j++){
    const q=j/6,v=(j+1)/6,A=node(q,0),B=node(v,0),a=alpha(q),b=alpha(v);
    for(const edge of [-1,1]){
     const C=node(v,edge),D=node(q,edge);
     m.vertex(A,ivory,a*.89);m.vertex(B,ivory,b*.89);m.vertex(C,0xffbd76,0);
     m.vertex(C,0xffbd76,0);m.vertex(D,0xffbd76,0);m.vertex(A,ivory,a*.89);
    }
   }
   for(const [q,v] of [[0,.5],[.5,1]])ray(m,node(q,0),node(v,0),.060-.033*q,.060-.033*v,alpha(q)*.84,alpha(v)*.84,paleGold,ivory,3.0);
  }
 }
}
// The perimeter is woven from folded ribbons with a bright diagonal
// crease and two soft edges. They expand with the original field weave;
// nothing extends the locked target or introduces another hit.
export function riteFieldWeaveWidth(alpha:number){return .12+.19*clamp(alpha);}
function fieldWeaveRibbon(m:Mesh,e:FxEvent,l1:number,y1:number,f1:number,l2:number,y2:number,f2:number,alpha:number){
 const dl=l2-l1,df=f2-f1,d=Math.hypot(dl,df);
 if(alpha<.003||d<.0001)return;
 const nl=-df/d,nf=dl/d,w=riteFieldWeaveWidth(alpha),l=(l1+l2)*.5,f=(f1+f2)*.5,y=(y1+y2)*.5;
 const A=point(e,l1,y1,f1),B=point(e,l2,y2,f2),C=point(e,l+nl*.105,y+.075,f+nf*.105);
 for(const side of [-1,1]){
  const D=point(e,l+nl*.06*side-dl/d*w*.20*side,y+w*side,f+nf*.06*side-df/d*w*.20*side);
  m.vertex(A,ivory,alpha*.50);m.vertex(C,ivory,alpha*.95);m.vertex(D,paleGold,0);
  m.vertex(C,ivory,alpha*.95);m.vertex(B,ivory,alpha*.26);m.vertex(D,paleGold,0);
 }
}
function matrix(m:Mesh,e:FxEvent,age:number){
 const s=riteFieldCue(age),a=s.rise*s.fade;if(a<.003)return;
 const lo=-.45,hi=7.6,w=2.6,h=.14+1.6*s.rise;
 const P=(l:number,y:number,f:number)=>point(e,l,y,f);
 const line=(l1:number,y1:number,f1:number,l2:number,y2:number,f2:number,width:number,alpha:number,col=paleGold)=>ray(m,P(l1,y1,f1),P(l2,y2,f2),width,width*.82,alpha,alpha*.85,col,ivory,2.8);
 const curtain=(a0:Point,b0:Point,c0:Point,d0:Point,opacity:number)=>{
  m.vertex(a0,paleGold,opacity*.80);m.vertex(b0,paleGold,opacity*.80);m.vertex(c0,ivory,opacity*.06);
  m.vertex(c0,ivory,opacity*.06);m.vertex(d0,ivory,opacity*.06);m.vertex(a0,paleGold,opacity*.80);
 };
 // Soft lower curtain fades to clear near top; pillars and lower rim are
 // the strongest part. Overlapping translucent interior is restrained.
 for(const side of [-1,1]){
  curtain(P(side*w,.12,lo),P(side*w,.12,hi),P(side*w,h,hi),P(side*w,h,lo),a*.24);
  line(side*w,.12,lo,side*w,.12,hi,.083,a*.85,ivory);
  line(side*w,h,lo,side*w,h,hi,.021,a*.39);
  for(const z of [lo,hi]){
   ray(m,P(side*w,.09,z),P(side*w,h+.45,z),.066,.009,a*.93,a*.48,paleGold,ivory,5);
   ray(m,P(side*w,.13,z),P(side*(w+.55*s.sweep),.13,z+(z===lo?-1:1)*.52*s.sweep),.055,.005,s.burst*.8,0,ivory,ivory,4);
  }
  // Slanted overlapping strips emerge as the shock traverses the field.
  // Stop the strips at the field's own edge rather than drawing a global grid.
  for(let i=0;i<9;i++){
   const f=lo+(hi-lo)*i/8,phase=clamp(s.sweep*1.65-i*.065),alpha=s.weave*phase*(.48+.38*Math.sin(i*1.87)**2);
   for(const dir of [-1,1]){
    const end=clamp(f+dir*1.34,lo,hi);
    fieldWeaveRibbon(m,e,side*w,.20,f,side*w,.2+(h-.2)*Math.min(1,Math.abs(end-f)/1.34),end,alpha);
   }
  }
 }
 for(const z of [lo,hi]){
  curtain(P(-w,.12,z),P(w,.12,z),P(w,h,z),P(-w,h,z),a*.20);
  line(-w,.12,z,w,.12,z,.074,a*.88,ivory);line(-w,h,z,w,h,z,.018,a*.30);
  for(let i=0;i<6;i++){
   const l=-w+2*w*i/5;
   for(const dir of [-1,1]){
    const end=clamp(l+dir*.94,-w,w);
    fieldWeaveRibbon(m,e,l,.17,z,end,.17+(h-.17)*Math.abs(end-l)/.94,z,s.weave*.55);
   }
  }
 }
 // The original straight flickering bars become one shaped shockfront
 // and a short outward sweep inside the same captured rectangular area.
 fieldBlast(m,e,age,lo,hi,w,h);
}
// A distinct celestial response is confined to the actual signature state.
export function riteSkyBeat(kind:'domain'|'oath',age:number){
 const rise=smoothR(age/.42);
 if(kind==='domain')return {strength:rise,red:rise};
 const remaining=1-smoothR((age-.96)/1.34);
 return {strength:remaining,red:1-smoothR(age/.64)};
}
// A localized persistent warm halo and rising white wind, not a filter.
// The fixed cast origin survives the caster's movement. On resolution it
// shrinks and fades into the independent Purity/Chaos release.
// A short, camera-safe opening gesture during the actual domain. Inputs
// remain live. Both envelopes reach exact zero without a hard return cut.
export function riteSignatureIntro(age:number){
 const rise=smoothR(age/.19),fall=1-smoothR((age-.37)/.39);
 const shot=rise*fall, palm=smoothR((age-.05)/.12)*(1-smoothR((age-.40)/.28));
 return {shot,palm};
}
// The local signature hand blooms upward like a small fantasy crystal
// flower instead of a camera-plane sigil. This uses the same static
// buffer/draw and existing intro cue; no new projectile or hit.
export function ritePalmBloomCue(age:number,palm:number){
 const rise=smoothR((age-.05)/.21),settle=smoothR((age-.40)/.28);
 const scale=.18+.24*clamp(palm);
 return {width:scale*(.82+.18*rise),height:scale*(.38+.62*rise)*(1-.30*settle),turn:age*1.6};
}
export function ritePalmGlyph(){
 const m=new Mesh(),red=0xff7763,gold=0xffe6aa,core=0xfff9e9;
 const ring=(t:number,r:number,y:number):Point=>[r*Math.cos(t),y,r*Math.sin(t)];
 // Thin horizontal collar and translucent radial petal folds.
 for(let i=0;i<16;i++){
  const t=i*TAU/16,u=(i+1)*TAU/16;
  ray(m,ring(t,.67,.015),ring(u,.67,.015),.026,.026,.64,.64,gold,core,2.7);
 }
 for(let k=0;k<6;k++){
  const theta=k*TAU/6,outer=k%2===0;
  const node=(q:number,w:number):Point=>{
   const t=theta+.38*q+w*.29*Math.sin(Math.PI*q),r=.16+(.60+.10*Number(outer))*Math.sin(Math.PI*q*.66);
   return ring(t,r,.04+(.70+.31*Number(outer))*q+w*.085*Math.sin(Math.PI*q));
  };
  for(let i=0;i<3;i++){
   const q=i/3,v=(i+1)/3,A=node(q,0),B=node(v,0),a=.78*Math.sin(Math.PI*q*.76)+.16,b=.78*Math.sin(Math.PI*v*.76)+.16;
   for(const side of [-1,1]){
    const C=node(v,side),D=node(q,side);
    m.vertex(A,core,a);m.vertex(B,core,b);m.vertex(C,side===1?gold:red,0);
    m.vertex(C,side===1?gold:red,0);m.vertex(D,gold,0);m.vertex(A,core,a);
   }
  }
  ray(m,node(0,0),node(.52,0),.032,.023,.70,.90,gold,core,2.8);
  ray(m,node(.52,0),node(1,0),.023,.008,.90,.38,gold,core,2.8);
 }
 // Faceted crimson crystal at the heart, with bright upper facets.
 const top:Point=[0,1.22,0],base:Point=[0,.05,0];
 for(let i=0;i<6;i++){
  const t=i*TAU/6,u=(i+1)*TAU/6,A=ring(t,.24,.68),B=ring(u,.24,.68),C=ring(t,.15,.25),D=ring(u,.15,.25);
  m.vertex(top,core,.85);m.vertex(A,i%2?red:gold,.82);m.vertex(B,red,.82);
  m.vertex(A,red,.82);m.vertex(B,red,.82);m.vertex(D,0xc83d45,.70);
  m.vertex(D,0xc83d45,.70);m.vertex(C,0xc83d45,.70);m.vertex(A,red,.82);
  m.vertex(base,gold,.45);m.vertex(C,red,.70);m.vertex(D,red,.70);
 }
 // Four short stars along the collar, horizontal rather than a screen
 // facing flash, so the flower remains attached to the palm.
 for(let i=0;i<4;i++){const t=i*TAU/4;ray(m,ring(t,.06,.12),ring(t,.85,.10),.040,.006,.84,.12,gold,core,2.7);}
 return m;
}
// A short winding white bloom is only the opening of Prayer; waiting
// for a choice retains the narrower warm halo and two feather sigils.
// Independent layers share the fixed target, not the avatar or camera.
export function ritePrayerBloomCue(age:number){
 const grow=smoothR((age-.02)/.23),bloom=beat(age,.025,.66);
 const settle=smoothR((age-.27)/.28),sigil=smoothR((age-.19)/.28);
 return {grow,bloom,settle,sigil};
}
function prayerWindBloom(m:Mesh,e:FxEvent,age:number,r:number,a:number){
 const s=ritePrayerBloomCue(age),alpha=a*s.bloom;if(alpha<.003)return;
 for(let k=0;k<5;k++){
  const phase=k*TAU/5+age*2.8;
  const node=(q:number,w:number):Point=>{
   const theta=phase+1.58*q,rr=r*(.20+.80*q+s.grow*.06)+w*(.15+.37*Math.sin(Math.PI*q));
   return point(e,rr*Math.cos(theta),.19+(1.35+.60*s.grow)*Math.sin(Math.PI*q*.87)+w*.29*Math.sin(Math.PI*q),rr*Math.sin(theta));
  };
  for(let i=0;i<10;i++){
   const q=i/10,v=(i+1)/10,A=node(q,0),B=node(v,0),fa=alpha*Math.sin(Math.PI*q)**.67,fb=alpha*Math.sin(Math.PI*v)**.67;
   // Soft white interior, transparent curling edges; the crease carries
   // a brief radiant core without an opaque ground-wide disc.
   for(const side of [-1,1]){
    const C=node(q,side),D=node(v,side);
    m.vertex(A,ivory,fa*.62);m.vertex(B,ivory,fb*.62);m.vertex(D,paleGold,0);
    m.vertex(D,paleGold,0);m.vertex(C,paleGold,0);m.vertex(A,ivory,fa*.62);
   }
   ray(m,A,B,.020+.035*q,.020+.035*v,fa*.80,fb*.80,paleGold,ivory,3.2);
  }
  const tip=node(.8,0),l=(tip[0]-e.x)*Math.cos(e.angle)-(tip[2]-e.z)*Math.sin(e.angle),f=(tip[0]-e.x)*Math.sin(e.angle)+(tip[2]-e.z)*Math.cos(e.angle);
  feather(m,e,l,tip[1]-e.y,f,phase,.46,ivory,alpha*.6);
 }
}
// Two suspended fantasy crystals inside the Prayer seal. Their facets
// precess in opposite directions and keep depth when seen edge-on.
export function ritePrayerSigilTurn(t:number,side:number){
 return side*(t*.94+.38)+.18*Math.sin(t*1.6+side);
}
function prayerSigil(m:Mesh,e:FxEvent,side:number,h:number,r:number,a:number,t:number){
 if(a<.003)return;
 const l=side*r,y=h+.02+.11*Math.sin(t*2.1+side),f=.14*side,rotate=.20*Math.sin(t*1.5+side);
 // A pair of fantasy feather-shaped four-point crystals. No grid,
 // text, icon screen overlay or borrowed reference artwork.
 const P=(u:number,v:number):Point=>point(e,l+u*Math.cos(rotate),y+v,f+u*Math.sin(rotate));
 if(a>=.005){
  const turn=ritePrayerSigilTurn(t,side),tilt=.12*Math.sin(t*2.1+side);
  const local=(u:number,v:number,d:number):Point=>point(e,l+u*Math.cos(turn)-d*Math.sin(turn),y+v+tilt*u,f+u*Math.sin(turn)+d*Math.cos(turn));
  const top=local(0,.52,0),bottom=local(0,-.44,0);
  const corners=[local(-.35,-.04,0),local(0,-.04,.23),local(.35,-.04,0),local(0,-.04,-.23)];
  for(let i=0;i<4;i++){
   const C=corners[i],D=corners[(i+1)%4],power=(i%2===0?.46:.30)*a;
   m.vertex(top,ivory,a*.64);m.vertex(C,paleGold,power);m.vertex(D,0xffba70,power*.55);
   m.vertex(bottom,paleGold,a*.41);m.vertex(D,ivory,power*.55);m.vertex(C,0xffba70,power);
   ray(m,i%2===0?top:bottom,C,.025,.018,a*.68,a*.49,0xffb56c,ivory,2.7);
  }
  const mid=local(0,.03,0);
  for(const C of [corners[0],corners[2]]){m.vertex(top,ivory,a*.58);m.vertex(mid,paleGold,a*.70);m.vertex(C,ivory,0);}
  return;
 }
 const tip=P(0,.52),base=P(0,-.44),left=P(-.30,-.04),right=P(.30,-.04),core=P(0,.03);
 for(const [x,z] of [[tip,left],[left,base],[base,right],[right,tip]] as [Point,Point][])ray(m,x,z,.025,.018,a*.68,a*.49,0xffb56c,ivory,2.7);
 for(const edge of [left,right]){
  m.vertex(tip,ivory,a*.46);m.vertex(core,paleGold,a*.70);m.vertex(edge,0xffba70,0);
  m.vertex(base,paleGold,a*.39);m.vertex(core,ivory,a*.70);m.vertex(edge,0xffba70,0);
 }
 ray(m,base,tip,.017,.007,a*.70,a*.43,paleGold,ivory,3);
}
function prayerGather(m:Mesh,e:FxEvent,age:number){
 const a=ritePrayerAlpha(age,e.rite.fadeAge);if(a<.003)return;
 const s=ritePrayerBloomCue(age),rise=smoothR(age/.30),leave=e.rite.fadeAge===undefined?0:smoothR((age-e.rite.fadeAge)/RITE_PRAYER_FADE);
 const r=(.45+2.55*rise)*(1-.26*leave),halo=(.52+1.14*rise)*(1-.18*leave),h=1.57+.14*Math.sin(age*3.1)+.22*leave;
 ring(m,e,r,.17,.047,a*(.55-.16*s.settle),paleGold,28);
 ring(m,e,r*.86,.23,.033,a*.34,ivory,22);
 ring(m,e,halo,h,.053,a*.74,0xffb66b,32);
 for(const side of [-1,1]){
  const start=age*1.25+side*Math.PI*.5;
  trajectory(m,e,q=>point(e,Math.cos(start+q*Math.PI*1.58)*halo*.97,h+.14*Math.sin(q*Math.PI*2),Math.sin(start+q*Math.PI*1.58)*halo*.97),0,1,.046,a*.55,0xffd49b,10);
  prayerSigil(m,e,side,h-.10,halo+.27,a*s.sigil*.88,age);
 }
 for(let i=0;i<4;i++){
  const theta=i*TAU/4-age*1.8;
  const curve=(q:number)=>{const angle=theta+q*1.6,rr=r*(.94-.46*q);return point(e,rr*Math.cos(angle),.19+(h-.20)*q+.17*Math.sin(Math.PI*q),rr*Math.sin(angle));};
  trajectory(m,e,curve,0,1,.050,a*.35,ivory,7);
  const ang=theta+1.42;feather(m,e,halo*.88*Math.cos(ang),h+.12,halo*.88*Math.sin(ang),ang+.8,.27,paleGold,a*.47);
 }
 prayerWindBloom(m,e,age,r,a);
}
// Purity is a single luminous downpour: the ground seal ignites, the
// columns rapidly descend and stay tall while their inner streaks fall,
// then fade into the seal. Unlike Oath, no suspended canopy.
export function ritePurityFlow(age:number){
 const rise=smoothR((age-.015)/.14),linger=1-smoothR((age-.88)/.56);
 return {rise,linger,seal:beat(age,0,1.5),flow:rise*linger};
}
// Independent downward packets travel inside the established remote pillar.
export function ritePurityRainCue(age:number,column:number,packet:number){
 const phase=((age*1.9+packet/3+column*.14)%1+1)%1;
 const head=1-phase,tail=Math.min(1,head+.29);
 return {head,tail,alpha:Math.sin(Math.PI*phase)**.45};
}
// A folded splash translates falling energy into a shallow expanding
// fan. It uses fewer references than the three former crossed rays.
function puritySplash(m:Mesh,e:FxEvent,l:number,f:number,theta:number,age:number,local:number,column:number){
 const phase=((age*2.2+column*.17)%1+1)%1,spread=.55+.65*phase;
 const power=local*(.44+.56*Math.sin(Math.PI*phase));
 for(let k=0;k<3;k++){
  const t=theta+k*TAU/3+.21*phase;
  const node=(q:number,side:number):Point=>point(e,l+q*spread*Math.cos(t)+side*.34*Math.sin(Math.PI*q)*Math.sin(t),.19+.44*Math.sin(Math.PI*q)*(1-.55*phase)+side*.065*Math.sin(Math.PI*q),f+q*spread*Math.sin(t)-side*.34*Math.sin(Math.PI*q)*Math.cos(t));
  for(let j=0;j<3;j++){
   const q=j/3,v=(j+1)/3,A=node(q,0),B=node(v,0),a=power*(1-q)*.85,b=power*(1-v)*.85;
   for(const side of [-1,1]){
    const C=node(v,side),D=node(q,side);
    m.vertex(A,ivory,a);m.vertex(B,ivory,b);m.vertex(C,paleGold,0);
    m.vertex(C,paleGold,0);m.vertex(D,paleGold,0);m.vertex(A,ivory,a);
   }
  }
 }
}
function purityRelease(m:Mesh,e:FxEvent,age:number,r:number){
 const s=ritePurityFlow(age);if(s.seal<.003)return;
 const rr=r*(.37+.63*smoothR(age/.19)),white=0xfffdf5,blue=0xc4e8ff;
 ring(m,e,rr,.16,.069,s.seal*.89,paleGold,40);
 ring(m,e,rr*.83,.20,.045,s.seal*.68,white,32);
 ring(m,e,rr*.48,.18,.041,s.seal*.44,blue,24);
 for(let i=0;i<6;i++){
  const theta=i*TAU/6+age*.47;
  trajectory(m,e,q=>point(e,Math.cos(theta+q*1.52)*rr*(.24+.74*q),.19+.23*Math.sin(Math.PI*q),Math.sin(theta+q*1.52)*rr*(.24+.74*q)),0,1,.085,s.seal*.67,white,9);
 }
 for(let i=0;i<7;i++){
  const theta=i*TAU/6+.19,rad=i===6?0:r*(.53+.13*(i%2)),l=rad*Math.cos(theta),f=rad*Math.sin(theta);
  const local=smoothR((age-.015-(i%3)*.035)/.16)*s.linger;
  if(local<.003)continue;
  const h=i===6?7.4:6.25+.65*(i%3),head=1-s.rise;
  const base=(i===6?.76:.53)+.09*(i%3);
  const node=(q:number,side:number,axis:number):Point=>{
   const w=base*(.71+.28*Math.sin(Math.PI*q)+.07*Math.sin(age*12+q*8+i));
   const a=theta+axis*Math.PI*.5+.15*Math.sin(q*7-age*5+i);
   return point(e,l+side*w*Math.cos(a)+.11*Math.sin(q*8+i+age*7),.20+h*(head+q*s.rise),f+side*w*Math.sin(a)+.11*Math.cos(q*8+i+age*7));
  };
  for(let k=0;k<8;k++){
   const q=k/8,v=(k+1)/8;
   const alpha=(x:number)=>local*(.44+.25*Math.sin(x*11+age*17+i)**2)*(1-.32*x);
   for(const axis of [0,1])for(const side of [-1,1]){
    const A=node(q,0,axis),B=node(v,0,axis),C=node(v,side,axis),D=node(q,side,axis);
    // Warm exterior and a soft blue-white centre, transparent silhouette;
    // crossing world-space strips retain width from every camera angle.
    m.vertex(A,i===6?blue:white,alpha(q));m.vertex(B,white,alpha(v));m.vertex(C,paleGold,0);
    m.vertex(C,paleGold,0);m.vertex(D,paleGold,0);m.vertex(A,i===6?blue:white,alpha(q));
   }
  }
  for(let k=0;k<3;k++){
   const rain=ritePurityRainCue(age,i,k),d=(k-1)*base*.47;
   const A=point(e,l+d*Math.cos(theta),.19+h*(head+rain.head*s.rise),f+d*Math.sin(theta));
   const B=point(e,l+d*Math.cos(theta+.1),.19+h*(head+rain.tail*s.rise),f+d*Math.sin(theta+.1));
   ray(m,A,B,.040,.022,local*.74*rain.alpha,local*.14*rain.alpha,i===6?blue:paleGold,white,3.8);
  }
  if(local*.58>=.003)puritySplash(m,e,l,f,theta,age,local*smoothR((s.rise-.75)/.25),i);
 }
}
// The three domain selections are visually distinct from ordinary
// Prayer choices: successive wind rings unfold around the committed point.
// Their ordinal only changes geometry, not damage, cooldown or input.
export function riteDomainChoiceCue(age:number){
 return {open:smoothR(age/.25),crest:beat(age,.025,.59),wake:beat(age,.12,.73)};
}
// The first Domain choice has a deliberate upright pair of pressure arches
// instead of five nearly identical spiral strips. Subsequent choices retain
// their quicker circular wake. All positions are relative to the locked target.
export function riteDomainFirstArch(k:number,q:number,w:number,age:number,spread:number):Point{
 const group=k%2===0?1:-1,theta=k*TAU/5+age*2.7;
 const envelope=Math.sin(Math.PI*q),a=theta+group*q*1.52;
 const rr=spread*(.29+.70*q)+w*.23*envelope;
 return [rr*Math.cos(a),.22+(k<2?2.16:1.04)*envelope+w*.28*envelope,rr*Math.sin(a)];
}
// The final selection sweeps across the locked point as three broad
// overlapping bursts, rather than three narrow straight ray trails. The
// luminous crest bows upward; two folded edges fade inward at both ends.
export function riteDomainFinalSweep(k:number,q:number,w:number,age:number,spread:number):Point{
 const u=clamp(q),bell=Math.sin(Math.PI*u),open=smoothR(age/.25),theta=k*TAU/3+.41;
 const along=spread*.96*(2*u-1),cross=(.11+.17*open)*spread*bell*(k===1?-1:1)+w*(.30+.24*open)*bell;
 return [along*Math.cos(theta)-cross*Math.sin(theta),
  .22+(.55+.24*open)*bell+w*.15*bell,
  along*Math.sin(theta)+cross*Math.cos(theta)];
}
function domainFinalSweep(m:Mesh,e:FxEvent,age:number,spread:number,alpha:number,color:number){
 if(alpha<.003)return;
 // At the dim tail preserve the old sparse ray retirement exactly.
 if(alpha<.055){
  for(let k=0;k<3;k++){
   const theta=k*TAU/3+.41,curve=(q:number)=>point(e,spread*(2*q-1)*Math.cos(theta),.20+.18*Math.sin(Math.PI*q),spread*(2*q-1)*Math.sin(theta));
   trajectory(m,e,curve,0,1,.10,alpha,ivory,10);
  }
  return;
 }
 for(let k=0;k<3;k++){
  const node=(q:number,w:number):Point=>{const p=riteDomainFinalSweep(k,q,w,age,spread);return point(e,p[0],p[1],p[2]);};
  const power=(q:number)=>alpha*Math.sin(Math.PI*q)**.67;
  for(let j=0;j<10;j++){
   const q=j/10,v=(j+1)/10,A=node(q,0),B=node(v,0),aa=power(q),bb=power(v);
   for(const side of [-1,1]){
    const C=node(v,side),D=node(q,side);
    m.vertex(A,ivory,aa);m.vertex(B,ivory,bb);m.vertex(C,color,0);
    m.vertex(C,color,0);m.vertex(D,color,0);m.vertex(A,ivory,aa);
   }
  }
  for(let j=0;j<5;j++){
   const q=j/5,v=(j+1)/5;
   ray(m,node(q,0),node(v,0),.035+.035*Math.sin(Math.PI*q),.035+.035*Math.sin(Math.PI*v),power(q)*.85,power(v)*.85,paleGold,ivory,2.4);
  }
 }
}
function domainChoice(m:Mesh,e:FxEvent,age:number,r:number){
 const s=riteDomainChoiceCue(age),n=Math.max(1,Math.min(3,e.rite.strength));
 const color=e.rite.color===0?0xff927a:e.rite.color===1?paleGold:0xc9ecff;
 if(Math.max(s.crest,s.wake)<.003)return;
 const spread=r*(.23+.77*s.open);
 ring(m,e,spread,.18,.071,s.crest*.80,ivory,40);
 ring(m,e,spread*.81,.24,.048,s.wake*.63,color,32);
 // Wind ribbons curl vertically on the first pick, then flatten into
 // faster successive waves; a warm/cool edge hints at the selected skill.
 for(let k=0;k<4+n;k++){
  const theta=k*TAU/(4+n)+age*(n===1?2.7:4.7);
  const node=(q:number,w:number):Point=>{
   if(n===1){const p=riteDomainFirstArch(k,q,w,age,spread);return point(e,p[0],p[1],p[2]);}
   const a=theta+q*1.55,rr=spread*(.29+.70*q)+w*.23*Math.sin(Math.PI*q);
   return point(e,rr*Math.cos(a),.22+.42*Math.sin(Math.PI*q)+w*.16*Math.sin(Math.PI*q),rr*Math.sin(a));
  };
  for(let j=0;j<10;j++){
   const q=j/10,v=(j+1)/10,A=node(q,0),B=node(v,0),aa=s.crest*.57*Math.sin(Math.PI*q),bb=s.crest*.57*Math.sin(Math.PI*v);
   for(const side of [-1,1]){
    const C=node(v,side),D=node(q,side);
    m.vertex(A,ivory,aa);m.vertex(B,ivory,bb);m.vertex(C,color,0);
    m.vertex(C,color,0);m.vertex(D,color,0);m.vertex(A,ivory,aa);
   }
   ray(m,A,B,.025+.018*q,.025+.018*v,aa,bb,color,ivory,2.7);
  }
 }
 // The second choice opens four cross-shaped light points; the last
 // choice adds diagonal ground sweeps rather than another identical pillar.
 if(n===2){
  for(let i=0;i<4;i++){
   const a=i*TAU/4+.63,rr=spread*.83,Y=1.04+.34*s.open,P=point(e,Math.cos(a)*rr,Y,Math.sin(a)*rr);
   const v:Point=[Math.cos(e.angle+a),0,-Math.sin(e.angle+a)];
   flare(m,P,v,.34+.21*s.open,s.crest*.72,color,ivory,1.15);
  }
 }
 if(n===3){
  domainFinalSweep(m,e,age,spread,s.crest*.82,color);
  ring(m,e,spread*.60,.29,.066,s.crest*.64,ivory,24);
 }
 for(let i=0;i<6;i++){
  const a=i*TAU/6+age*.9,rr=spread*(.72+.25*(i%2));
  feather(m,e,rr*Math.cos(a),.32+.52*Math.sin(Math.PI*s.open),rr*Math.sin(a),a,.36,color,s.wake*.68);
 }
}
// Each ordinary Prayer choice is a brief local pressure burst. Two
// folded white-gold fronts cross over its seal, then a short light
// spine and drifting sparks resolve it. The authored shape is not the
// Domain ordinal visual and never follows the caster or changes damage.
export function ritePrayerRippleCue(age:number){
 return {open:smoothR(age/.25),crest:beat(age,.025,.59),wake:beat(age,.12,.69),
  shaft:beat(age,.09,.48),rise:smoothR((age-.09)/.18)};
}
// Secondary folded fronts distinguish the player's three Prayer choices.
// Red retains the original spiral; Yellow circles in opposite paired arcs;
// Blue sends two broad crossing wind fronts through the committed point.
// Their envelopes, height and reach stay within the same remote burst.
export function ritePrayerWakePoint(color:1|2,k:number,q:number,w:number,age:number,spread:number):Point{
 const edge=Math.sin(Math.PI*q);
 if(color===1){
  const pair=k-2,theta=pair*Math.PI+age*(pair===0?3.5:-3.5)+.38+(pair===0?1:-1)*q*2.7;
  const rr=spread*(.43+.50*Math.sin(Math.PI*q*.67))+w*.42*edge;
  return [rr*Math.cos(theta),.23+(.58+.40*pair)*edge+w*.30*edge,rr*Math.sin(theta)];
 }
 const theta=(k-2)*Math.PI*.5+.38,track=spread*.91*(2*q-1),side=w*.42*edge;
 return [track*Math.cos(theta)-side*Math.sin(theta),.23+.72*edge+w*.20*edge,track*Math.sin(theta)+side*Math.cos(theta)];
}
function prayerRipple(m:Mesh,e:FxEvent,age:number,r:number){
 const s=ritePrayerRippleCue(age);
 if(Math.max(s.crest,s.wake,s.shaft)<.003)return;
 const spread=r*(.22+.78*s.open),tint=e.rite.color===0?0xffd0b1:e.rite.color===2?0xd4edff:paleGold;
 ring(m,e,spread,.17,.047,s.wake*.64,tint,40);
 ring(m,e,spread*.70,.22,.036,s.crest*.54,ivory,32);
 // Broad tapered world-space waves, not flat bars: the middle crests
 // arch upward while the translucent edge rolls back near the ground.
 for(let k=0;k<4;k++){
  const theta=k*TAU/4+age*(k%2?2.5:-2.1)+.38,sweep=k%2?-1:1;
  const power=(k<2?s.crest:s.wake*.70),n=14;
  const node=(q:number,w:number):Point=>{
   if(k>=2&&(e.rite.color===1||e.rite.color===2)){const p=ritePrayerWakePoint(e.rite.color,k,q,w,age,spread);return point(e,p[0],p[1],p[2]);}
   const a=theta+sweep*q*2.35,rr=spread*(.34+.63*q),edge=Math.sin(Math.PI*q);
   return point(e,(rr+w*.42*edge)*Math.cos(a),
    .23+(k<2?1.52:.78)*edge+w*.30*edge,(rr+w*.42*edge)*Math.sin(a));
  };
  for(let j=0;j<n;j++){
   const q=j/n,v=(j+1)/n,A=node(q,0),B=node(v,0),aa=power*.73*Math.sin(Math.PI*q),bb=power*.73*Math.sin(Math.PI*v);
   for(const side of [-1,1]){
    const C=node(v,side),D=node(q,side);
    m.vertex(A,ivory,aa);m.vertex(B,ivory,bb);m.vertex(C,tint,0);
    m.vertex(C,tint,0);m.vertex(D,tint,0);m.vertex(A,ivory,aa);
   }
   ray(m,A,B,.020+.035*Math.sin(Math.PI*q),.020+.035*Math.sin(Math.PI*v),aa,bb,tint,ivory,3);
  }
 }
 if(s.shaft>.003){
  const high=.25+3.0*s.rise;
  ray(m,point(e,0,.17,0),point(e,0,high,0),.095,.019,s.shaft*.83,s.shaft*.62,ivory,0xffffff,3.8);
  for(let i=0;i<5;i++){
   const theta=i*TAU/5+.27,rr=spread*(.57+.10*(i%2)),height=.26+(1.35+.24*(i%3))*s.rise;
   ray(m,point(e,rr*Math.cos(theta),.19,rr*Math.sin(theta)),point(e,rr*.94*Math.cos(theta),height,rr*.94*Math.sin(theta)),.061,.012,s.shaft*.64,s.shaft*.39,tint,ivory,3.2);
   feather(m,e,rr*Math.cos(theta),.34+1.1*s.rise,rr*Math.sin(theta),theta+age*2,.39,ivory,s.wake*.61);
  }
 }
}
// A distinct raised-staff release pose and its brief upward framing.
// Exact zero endpoints keep the normal camera/locomotion recoverable.
export function riteOathCue(age:number){
 const rise=(t:number,d:number)=>smoothR((age-t)/d);
 const pose=rise(0,.10)*(1-rise(.58,.47)),raise=rise(0,.17)*(1-rise(.34,.48));
 const open=rise(.13,.21)*(1-rise(.58,.47)),frame=rise(0,.27)*(1-rise(1.05,1.25));
 return {pose,raise,open,frame,lift:.11*pose+.08*raise};
}
// Local final invocation: float, lift the staff, unfold the crystal
// companions, then bring the legs underneath before touching down.
// This does not move the game actor or the committed remote Oath.
export function riteOathInvocation(age:number,still=1){
 const rise=(start:number,duration:number)=>smoothR((age-start)/duration);
 const weight=rise(0,.095)*(1-rise(.72,.33))*clamp(still);
 const gather=rise(0,.20)*(1-rise(.27,.20));
 const release=rise(.20,.20)*(1-rise(.60,.34));
 const settle=rise(.58,.16)*(1-rise(.84,.21));
 return {weight,gather,release,settle,hover:weight*(.17*gather+.36*release+.055*settle),
  lean:-.23*gather-.09*release+.22*settle,head:weight*(-.24*gather-.16*release+.15*settle),
  roll:weight*(.10*gather-.08*release),yaw:weight*(-.18*gather+.13*release),
  spread:weight*(.12*gather+.52*release),wispLift:weight*(.18*gather+.44*release),wispBack:weight*(.17*gather+.46*release)};
}
export function riteOathInvocationLeg(age:number,side:number,still=1){
 const p=riteOathInvocation(age,still),lead=side===1;
 return {weight:p.weight,thigh:lead?-.34-.21*p.gather+.12*p.release+.18*p.settle:.23+.16*p.gather-.23*p.release-.04*p.settle,
  knee:lead?.21+.28*p.gather+.10*p.settle:.58+.10*p.gather-.29*p.release+.19*p.settle,
  ankle:lead?-.15-.14*p.gather:-.24+.09*p.release,roll:side*(.06+.05*p.release)};
}
// Pale suspended world-space canopy, not a screen overlay or red sky.
// Spiral ribbons use independent transparent edges; descending points
// travel from that canopy to the real cast area without new hit events.
export function riteOathShaft(age:number,start:number,h:number){
 const u=clamp((age-start)/.43),head=.18+(h-.18)*(1-u)**1.5;
 return {head,tail:Math.min(h+.1,head+1.6+1.1*u),alpha:beat(age,start,.94),impact:beat(age,start+.43,.39)};
}
// A falling Oath packet has a brilliant axis and four folded, tapering
// curtains; its lower rim fans outward as the packet touches the ground.
// The old shaft age and anchor are the only inputs, not new hit events.
export function riteOathShaftWidths(age:number,start:number,i:number){
 const u=clamp((age-start)/.43),land=smoothR((u-.65)/.35);
 return [.10+(i%3)*.014+.25*land,.21+.06*Math.sin(Math.PI*u),.023] as const;
}
function oathShaftColumn(m:Mesh,e:FxEvent,l:number,f:number,theta:number,age:number,start:number,i:number,h:number){
 const s=riteOathShaft(age,start,h),w=riteOathShaftWidths(age,start,i);
 if(s.alpha*.91<.003||s.tail-s.head<.0001)return;
 const levels=[s.head,s.head+(s.tail-s.head)*.45,s.tail],alpha=[s.alpha*.91,s.alpha*.77,s.alpha*.41];
 // Axis and radial stations are shared by adjacent triangles. Keep
 // their original arithmetic, coordinates and emission order exactly.
 const axis=levels.map(y=>point(e,l,y,f));
 for(let k=0;k<4;k++){
  const a=theta+k*TAU/4,c=Math.cos(a),s=Math.sin(a);
  const rad=levels.map((y,j)=>point(e,l+w[j]*c,y,f+w[j]*s));
  for(let j=0;j<2;j++){
   const A=axis[j],B=axis[j+1],C=rad[j+1],D=rad[j];
   m.vertex(A,0xffffff,alpha[j]);m.vertex(B,ivory,alpha[j+1]);m.vertex(C,paleGold,0);
   m.vertex(A,0xffffff,alpha[j]);m.vertex(C,paleGold,0);m.vertex(D,paleGold,0);
  }
 }
}
// A broad pearlescent annulus surrounds a shaded suspended eclipse.
// This is a fixed world-space veil, visible from below (no sky overlay).
// The two radial phase waves give the annulus its winding cloud folds.
export function riteOathCorona(age:number){
 const open=smoothR((age-.08)/.38),fade=1-smoothR((age-1.48)/.82);
 return {alpha:open*fade,turn:age*.54,core:.235+.045*open};
}
function oathVeil(m:Mesh,e:FxEvent,age:number,r:number,h:number,a:number){
 if(a<.003)return;
 const s=riteOathCorona(age),n=40,core=s.core;
 const bands=[core*.72,core,core+.055,.43,.62,.80,1];
 const stone=0x332b31,smoke=0x998075,cream=0xffeed3;
 const sample=(theta:number,q:number,i:number)=>{
  const t=theta+s.turn+q*1.72;
  const fold=.5+.5*Math.sin(t*5+q*7+.7*Math.sin(t*3-q*5));
  const strands=.5+.5*Math.sin(t*3-q*12);
  // Ring nodes remain concentric in world-space: the small eclipse core
  // is softly domed beneath the halo, with a bright luminous shoulder.
  const ripple=Math.sin(Math.PI*q)*(.12*Math.sin(t*4+q*9)+.09*Math.cos(t*7));
  const y=h-.46*(1-q)**2+ripple;
  const p=point(e,r*q*Math.cos(theta),y,r*q*Math.sin(theta));
  const shade=i===0?stone:i===1?mix(stone,0x806454,.24):i===2?ivory:
    i===3?mix(smoke,cream,.40+.49*fold):i===4?mix(smoke,cream,.26+.61*strands):
    i===5?mix(smoke,cream,.25+.69*fold):cream;
  const alpha=i===0?a*.84:i===1?a*.70:i===2?a*.78:i===3?a*(.23+.40*fold):
    i===4?a*(.18+.36*strands):i===5?a*(.13+.39*fold):0;
  return {p,shade,alpha};
 };
 const put=(v:ReturnType<typeof sample>)=>m.vertex(v.p,v.shade,v.alpha);
 const centre=point(e,0,h-.46,0);
 // A rolling pair of radial rows shares each authored fold sample
 // across adjacent bands and sectors. The final row is evaluated at
 // TAU rather than wrapping to zero, preserving even the seam bits.
 const row=(theta:number)=>bands.map((q,i)=>sample(theta,q,i));
 let current=row(0);
 for(let j=0;j<n;j++){
  const next=row((j+1)*TAU/n);
  m.vertex(centre,stone,a*.9);put(current[0]);put(next[0]);
  for(let i=1;i<bands.length;i++){
   const C=current[i-1],D=next[i-1],E=next[i],F=current[i];
   put(C);put(D);put(E);put(C);put(E);put(F);
  }
  current=next;
 }
 // An unbroken corona at the inner boundary, not a series of unrelated
 // thin curls. Its small thickness leaves the world beyond visible.
 ring(m,e,r*(core+.055),h-.23,.059,a*.73,paleGold,32);
}
function oathRelease(m:Mesh,e:FxEvent,age:number,r:number,count:number){
 const open=smoothR(age/.32),close=1-smoothR((age-1.48)/.82),a=smoothR(age/.07)*close;
 if(a<.003)return;
 const rr=r*(.36+.34*open),h=6.30+.055*r;
 // Opening ground flash remains aligned with the actual Oath footprint.
 const burst=beat(age,0,.82),spread=r*(.30+.70*smoothR(age/.43));
 ring(m,e,spread,.17,.061,burst*.76,ivory,36);
 ring(m,e,spread*.83,.24,.046,burst*.55,paleGold,32);
 const canopy=smoothR((age-.08)/.38)*close;
 ring(m,e,rr,h,.073,canopy*.74,ivory,36);
 ring(m,e,rr*.90,h+.19,.043,canopy*.56,paleGold,32);
 oathVeil(m,e,age,rr,h+.12,canopy);
 // Narrow white shafts emerge from different positions under the canopy,
 // fall toward the ground, then leave little short-lived impact fans.
 for(let i=0;i<count;i++){
  const theta=i*TAU/count+(i%3)*.10,rad=rr*(.24+.64*((i*7)%count)/Math.max(1,count-1));
  const l=rad*Math.cos(theta),f=rad*Math.sin(theta),start=.19+(i%7)*.105;
  const shaft=riteOathShaft(age,start,h);
  oathShaftColumn(m,e,l,f,theta,age,start,i,h);
  if(shaft.impact>.003){
   for(let j=0;j<3;j++){const t=theta+j*TAU/3,extent=.56+.57*smoothR((age-start-.43)/.28);
    ray(m,point(e,l,.19,f),point(e,l+extent*Math.cos(t),.28+.5*Math.sin(Math.PI*smoothR((age-start-.43)/.35)),f+extent*Math.sin(t)),.055,.006,shaft.impact*.84,0,paleGold,ivory,2.7);
   }
   feather(m,e,l,.43+.28*Math.sin(age*5),f,theta,.46,ivory,shaft.impact*.63);
  }
 }
}
// The local Chaos release has distinct gathering, arched eruption and
// dispersal stages. These are authored visual timings, not extra hit events.
export function riteChaosStages(age:number){
 const rise=(t:number,d:number)=>smoothR((age-t)/d);
 return {
  gather:rise(0,.09)*(1-rise(.27,.20)),
  arch:rise(.08,.27)*(1-rise(.70,.40)),
  burst:rise(.24,.18)*(1-rise(.64,.42)),
  residue:rise(.41,.19)*(1-rise(.91,.59)),
  pulse:rise(0,.045)*(1-rise(.09,.21))
 };
}
// A mixed Prayer release is a deliberate gathering and one emphatic
// forward sweep rather than the same two open arms as Purity. The local
// rig leans back, extends the free hand and recovers after the distant arch.
// No change to the player position, attack area or committed damage.
export function riteChaosGesture(age:number,still=1){
 const weight=smoothR(age/.09)*(1-smoothR((age-.76)/.26))*clamp(still);
 const gather=smoothR(age/.10)*(1-smoothR((age-.16)/.18));
 const sweep=smoothR((age-.16)/.22)*(1-smoothR((age-.51)/.22));
 const recoil=smoothR((age-.52)/.13)*(1-smoothR((age-.70)/.25));
 return {weight,gather,sweep,recoil,hover:weight*(.11*gather+.06*sweep-.10*recoil),
  lean:-.22*gather+.39*sweep-.15*recoil,yaw:weight*(-.37*gather+.17*sweep-.12*recoil),
  roll:weight*(.14*gather-.19*sweep+.07*recoil),head:weight*(-.16*gather+.12*sweep-.08*recoil)};
}
export function riteChaosLeg(age:number,side:number,still=1){
 const p=riteChaosGesture(age,still),lead=side===-1;
 return {weight:p.weight,thigh:lead?-.23-.41*p.sweep:.12+.34*p.sweep,
  knee:lead?.27+.18*p.gather+.22*p.recoil:.41+.32*p.sweep,
  ankle:lead?-.12-.11*p.sweep:-.24,roll:side*(.10+.08*p.sweep)};
}
const chaosRed=0xf84842,chaosRim=0xff927a,chaosDark=0x29121e;
function chaosSigil(m:Mesh,e:FxEvent,l:number,y:number,f:number,r:number,a:number,angle:number){
 if(a<.003)return;
 // Simple original four-point seals, tilted around their own world axes.
 const at=(theta:number,q:number)=>point(e,l+r*q*Math.cos(theta)*Math.cos(angle),y+r*q*Math.sin(theta),f+r*q*Math.cos(theta)*Math.sin(angle));
 for(let i=0;i<16;i++){
  const t=i*TAU/16,u=(i+1)*TAU/16;
  ray(m,at(t,1),at(u,1),.027,.027,a*.60,a*.60,chaosRed,0xffc7a6,2.1);
 }
 for(let i=0;i<4;i++){const t=i*TAU/4+agePhase(angle),u=t+TAU/4;
  ray(m,at(t,.77),at(u,.77),.022,.022,a*.72,a*.72,chaosRim,0xffe6c6,2);
 }
}
function agePhase(a:number){return a*.6;}
// A three-dimensional crystal heart with a warm winding seam. The
// old crossed discs became a faceted body; no camera-facing sprite,
// extra draw or borrowed model. Interior slices retain its dark centre
// while the thin shell catches light at every viewing angle.
export function riteChaosCorePoint(theta:number,latitude:number,spin:number){
 const lat=latitude-Math.PI*.5,c=Math.cos(lat),p=theta+spin;
 return [c*Math.cos(p),Math.sin(lat),c*Math.sin(p)] as Point;
}
function chaosCore(m:Mesh,e:FxEvent,y:number,f:number,size:number,a:number,burst:number){
 if(a<.003)return;
 const centre=point(e,0,y,f),spin=.45+burst*1.1,shellSize=size+.32;
 for(const axis of [0,Math.PI/3,Math.PI*2/3]){
  const at=(t:number)=>point(e,size*.78*Math.cos(t)*Math.cos(axis),y+size*.78*Math.sin(t),f+size*.78*Math.cos(t)*Math.sin(axis));
  for(let i=0;i<12;i++){
   const t=i*TAU/12,u=(i+1)*TAU/12;
   m.vertex(centre,chaosDark,a*.55*(1-.82*burst));m.vertex(at(t),chaosDark,a*.48);m.vertex(at(u),chaosDark,a*.48);
  }
 }
 const sample=(theta:number,q:number)=>{
  const v=riteChaosCorePoint(theta,q*Math.PI,spin);
  const twist=theta-q*TAU*.87;
  const seam=Math.pow(.5+.5*Math.cos(twist*2),5);
  const glow=.22+.78*seam;
  const color=mix(chaosDark,mix(chaosRed,0xffdb9f,seam*.49),glow);
  const alpha=a*(.30+.58*seam)*(.88+.12*burst);
  return {p:point(e,shellSize*v[0],y+shellSize*v[1],f+shellSize*v[2]),color,alpha};
 };
 const put=(v:ReturnType<typeof sample>)=>m.vertex(v.p,v.color,v.alpha);
 for(let i=0;i<16;i++)for(let j=0;j<6;j++){
  const t=i*TAU/16,u=(i+1)*TAU/16,q=j/6,v=(j+1)/6;
  const A=sample(t,q),B=sample(u,q),C=sample(u,v),D=sample(t,v);
  put(A);put(B);put(C);put(A);put(C);put(D);
 }
 // Shell clears the captured enemy body without relocating the exact
 // centroid. A visible rising crease follows its surface. At detonation the
 // original local flare reaches its original strength and extent.
 const node=(q:number)=>{const v=riteChaosCorePoint(q*TAU*1.25,Math.PI*(.09+.82*q),spin);return point(e,shellSize*1.03*v[0],y+shellSize*1.03*v[1],f+shellSize*1.03*v[2]);};
 trajectory(m,e,node,0,1,.028,a*.71,chaosRim,12);
 flare(m,centre,[Math.cos(e.angle),0,-Math.sin(e.angle)],size*(2+3*burst),a*.68*(.66+.34*burst),chaosRed,0xfff1d8,1.8);
}
function chaosRibbon(m:Mesh,e:FxEvent,node:(q:number)=>Point,start:number,end:number,width:number,alpha:number){
 if(alpha<.003||end<=start)return;
 for(let i=0;i<10;i++){
  const t=start+(end-start)*i/10,u=start+(end-start)*(i+1)/10;
  const a=node(t),b=node(u),wa=width*Math.sin(Math.PI*t)*(.7+.3*t),wb=width*Math.sin(Math.PI*u)*(.7+.3*u);
  const a0:Point=[a[0],a[1]-wa,a[2]],a1:Point=[a[0],a[1]+wa,a[2]],b0:Point=[b[0],b[1]-wb,b[2]],b1:Point=[b[0],b[1]+wb,b[2]];
  const aa=alpha*Math.sin(Math.PI*t),bb=alpha*Math.sin(Math.PI*u);
  for(const [x,y,z,ca,cb,cc,fa,fb,fc] of [
   [a,b,b1,chaosDark,chaosDark,chaosRed,aa,bb,0],[a,b1,a1,chaosDark,chaosRed,chaosRed,aa,0,0],
   [a,a0,b0,chaosDark,chaosRed,chaosRed,aa,0,0],[a,b0,b,chaosDark,chaosRed,chaosDark,aa,0,bb],
  ] as [Point,Point,Point,number,number,number,number,number,number][]) {
   m.vertex(x,ca,fa);m.vertex(y,cb,fb);m.vertex(z,cc,fc);
  }
 }
}
// Two folded crimson arch sheets enclose the captured target. The outer
// contour stays on the former arc; its illuminated inward face widens as
// Chaos opens, like a curved veil with a thin crest instead of a wire.
export function riteChaosArchPoint(age:number,index:number,q:number,w:number,r=7):Point{
 const open=smoothR((age-.06)/.32),rr=r*.48*(.30+.70*open),high=3.45*(.25+.75*open);
 const t=Math.PI*q,turn=index===0?0:Math.PI*.48,skew=(index===0?1:-1)*.19;
 const edge=(.14+.39*Math.sin(t)**.72)*(.32+.68*open),l=(rr-w*edge)*Math.cos(t);
 const y=.28+(high-w*edge)*Math.sin(t),f=l*Math.sin(turn)+skew*Math.sin(t*2)+w*.10*Math.sin(t*2);
 return [l*Math.cos(turn),y,f];
}
function chaosArch(m:Mesh,e:FxEvent,age:number,index:number,r:number,alpha:number){
 const node=(q:number,w:number):Point=>{const p=riteChaosArchPoint(age,index,q,w,r);return point(e,p[0],p[1],p[2]);};
 // Keep exact low-alpha retirement of the old wire; otherwise the new
 // sheet could allocate for a few invisible sub-threshold frames.
 if(alpha<.022){
  trajectory(m,e,q=>node(q,0),0,1,.095+index*.03,alpha,chaosRed,18);
  chaosRibbon(m,e,q=>{const p=node(q,0);return [p[0],p[1]-.12,p[2]]},0,1,.19,riteChaosStages(age).arch*.68);
  return;
 }
 for(let j=0;j<20;j++){
  const q=j/20,u=(j+1)/20,a=alpha*Math.sin(Math.PI*q*.93),b=alpha*Math.sin(Math.PI*u*.93);
  const strip=(x:number,y:number,A:number,B:number,c:number,d:number)=>{
   const P=node(q,x),Q=node(u,x),R=node(u,y),S=node(q,y);
   m.vertex(P,c,a*A);m.vertex(Q,c,b*A);m.vertex(R,d,b*B);
   m.vertex(R,d,b*B);m.vertex(S,d,a*B);m.vertex(P,c,a*A);
  };
  strip(-.21,0,0,.91,chaosRed,0xffd5bc);
  strip(0,.27,.91,.74,0xffd5bc,chaosRim);
  strip(.27,.75,.74,.52,chaosRim,chaosDark);
  strip(.75,1,.52,0,chaosDark,chaosRed);
 }
}
// Folded dark wings curl out of the committed Chaos centre. Their
// width is tangential as well as vertical, so a black feather silhouette
// reads from oblique cameras rather than degenerating into a thin line.
export function riteChaosPetalCue(age:number,k:number){
 const travel=smoothR((age-.24)/.54),phase=k*TAU/8+.15*(k%3);
 return {travel,phase,alpha:riteChaosStages(age).burst};
}
function chaosPetal(m:Mesh,e:FxEvent,age:number,k:number,r:number){
 const s=riteChaosPetalCue(age,k),end=s.travel,start=Math.max(0,end-.66);
 if(s.alpha<.003||end<=start)return;
 const radius=r*(.58+.18*(k%2));
 const node=(q:number,w:number):Point=>{
  const a=s.phase+.72*Math.sin(Math.PI*q),p=radius*q;
  const span=(.23+.46*Math.sin(Math.PI*q))*(.74+.26*(k%2));
  const l=Math.cos(a)*p-w*Math.sin(a)*span,f=Math.sin(a)*p+w*Math.cos(a)*span;
  return point(e,l,.92+1.50*Math.sin(Math.PI*q*.86)+.32*(k%3)+w*.38*Math.sin(Math.PI*q),f);
 };
 for(let i=0;i<7;i++){
  const t=i/7,v=(i+1)/7,q=start+(end-start)*t,u=start+(end-start)*v;
  const A=node(q,0),B=node(u,0);
  const a=s.alpha*Math.sin(Math.PI*t*.94),b=s.alpha*Math.sin(Math.PI*v*.94);
  for(const side of [-1,1]){
   const C=node(u,side*.73),D=node(q,side*.73),E=node(u,side),F=node(q,side);
   m.vertex(A,chaosDark,a*.97);m.vertex(B,chaosDark,b*.97);m.vertex(C,0x391726,b*.80);
   m.vertex(C,0x391726,b*.80);m.vertex(D,0x391726,a*.80);m.vertex(A,chaosDark,a*.97);
   m.vertex(D,0x391726,a*.80);m.vertex(C,0x391726,b*.80);m.vertex(E,chaosRed,0);
   m.vertex(E,chaosRed,0);m.vertex(F,chaosRed,0);m.vertex(D,0x391726,a*.80);
  }
  ray(m,A,B,.025,.014,a*.68,b*.68,chaosRed,0xffad94,2.4);
 }
}
function chaosRite(m:Mesh,e:FxEvent,age:number,r:number){
 const s=riteChaosStages(age),u=clamp(age/1.5);
 // No forward offset: the dark core is precisely over the captured enemy.
 const f=0,y=1.20+.22*s.arch;
 // Brief initial impact followed by the two converging sigils.
 for(const side of [-1,1]){
  const spread=1.32*(1-.66*smoothR(age/.34)),rune=.39+.13*s.gather;
  chaosSigil(m,e,side*spread,y+.20,f-.35,rune,s.gather,side*.37+age*1.1);
 }
 chaosCore(m,e,y,f,.28+.26*s.gather+.12*s.arch,Math.max(s.pulse*.85,s.gather*.75,s.arch*.72,s.burst),s.burst);
 // Two arching crescents grow vertically over the local release, separate
 // from the ordinary sky and the damage footprint.
 for(let j=0;j<2;j++)chaosArch(m,e,age,j,r,s.arch*.76);
 // Dark feather-shaped curtains fly outward as curved geometry, not
 // pasted imagery. The white/red core releases a crossing pulse.
 const travel=smoothR((age-.24)/.54);
 for(let i=0;i<8;i++){
  const theta=i*TAU/8+.15*(i%3),radius=r*(.58+.18*(i%2));
  chaosPetal(m,e,age,i,r);
  const a=theta+.38,q=.25+.75*travel;
  feather(m,e,Math.cos(a)*radius*q,.30+.85*Math.sin(Math.PI*u),Math.sin(a)*radius*q,a,.52,chaosRim,s.residue*.7);
 }
 for(const side of [-1,1]){
  ray(m,point(e,-side*r*.68,.95,-r*.32),point(e,side*r*.68,1.23,r*.32),.15,.026,s.burst*.77,s.burst*.48,chaosRed,0xffeee0,3.8);
 }
 ring(m,e,r*(.42+.58*travel),.19,.049,Math.max(s.pulse*.47,s.burst*.54,s.residue*.32),chaosRed,36);
}
// A single expansion as the territory opens. Direction is derived from
// the existing target anchor, not screen space; no grid or hit event.
export function riteDomainEntryCue(age:number){
 const r=8*clamp(age/.5),open=smoothR((age-.05)/.25);
 const burst=smoothR((age-.035)/.15)*(1-smoothR((age-.40)/.48));
 return {r,open,burst};
}
function domainBoundary(m:Mesh,e:FxEvent,age:number,a:number,clip?:ClipFrustum){
 const s=riteDomainEntryCue(age),r=s.r;
 if(r<=.001||a<.003)return;
 // The entire opening is contained inside this deliberately generous
 // sphere about the committed target; avoid building any remote mesh
 // while the portrait looks away from the effect.
 if(clip&&!riteHullVisible(clip,[[e.x,e.y,e.z]],r+3))return;
 const red=0xff786b,rose=0xffc7aa;
 // A pale blade-shaped outer rim and a separate softly lit band keep
 // the area legible through the red grade; existing range stays intact.
 ring(m,e,r,.18,.044,a*.73,paleGold,40,clip);
 ring(m,e,r*.78,.23,.033,a*.43,paleGold,32,clip);
 for(let j=0;j<40;j++){
  const t=j*TAU/40,u=(j+1)*TAU/40;
  const node=(theta:number,q:number):Point=>point(e,r*q*Math.cos(theta),.19+.08*Math.sin(theta*5-age*3)*s.open,r*q*Math.sin(theta));
  const A=node(t,.87),B=node(u,.87),C=node(u,.99),D=node(t,.99);
  if(clip&&!riteHullVisible(clip,[A,B,C,D]))continue;
  m.vertex(A,red,0);m.vertex(B,red,0);m.vertex(C,rose,a*.30);m.vertex(C,rose,a*.30);m.vertex(D,rose,a*.30);m.vertex(A,red,0);
 }
 // Curved luminous petals sweep rapidly outward during opening only.
 // Soft folded sheets and their bright central ridge suggest a local
 // wave front, not the reference's technology or camera-space tunnel.
 const power=a*s.burst;
 if(power>.003)for(let k=0;k<10;k++){
  const phase=k*TAU/10+.11*(k%2)+age*.55;
  const node=(q:number,w:number):Point=>{
   const theta=phase+.60*q+w*(.07+.10*Math.sin(q*Math.PI));
   const rr=r*(.16+.84*q),height=.20+(1.25+.22*(k%3))*Math.sin(Math.PI*q*.89)*s.open+w*.24*Math.sin(Math.PI*q);
   return point(e,rr*Math.cos(theta),height,rr*Math.sin(theta));
  };
  for(let j=0;j<8;j++){
   const q=j/8,v=(j+1)/8,A=node(q,0),B=node(v,0),f=power*Math.sin(Math.PI*q),g=power*Math.sin(Math.PI*v);
   for(const side of [-1,1]){
    const C=node(v,side),D=node(q,side);
    if(clip&&!riteHullVisible(clip,[A,B,C,D]))continue;
    m.vertex(A,ivory,f*.66);m.vertex(B,ivory,g*.66);m.vertex(C,red,0);
    m.vertex(C,red,0);m.vertex(D,rose,0);m.vertex(A,ivory,f*.66);
   }
  }
  trajectory(m,e,q=>node(q,0),0,1,.075,power*.85,paleGold,4,clip);
 }
 for(let i=0;i<12;i++){
  const t=i*TAU/12+age*.3;
  const l=Math.cos(t)*r*.85,y=1.5+Math.sin(t*2+age)*.4,f=Math.sin(t)*r*.85;
  if(!clip||riteHullVisible(clip,[point(e,l,y,f)],.4))feather(m,e,l,y,f,t,.56,ivory,a*.85);
 }
}
export function drawRite(m:Mesh,e:FxEvent,age:number,domainClip?:ClipFrustum){
 const {type:k,strength:n}=e.rite;
 if(k==='prayer'){prayerGather(m,e,age);return;}
 const u=clamp(age/riteLife(k)),a=clamp(age/.08)*Math.pow(1-u,.65);
 if(a<.003)return;
 if(k==='beam'){
  const c=e.rite.caster;
  normalBeams(m,c?{...e,x:c[0],y:c[1],z:c[2],flightRise:e.y-c[1],flightLength:Math.max(.4,Math.hypot(e.x-c[0],e.z-c[2]))}:e,age,e.rite.beat??0,c?Math.max(.4,Math.hypot(e.x-c[0],e.z-c[2])-.35):6);
 }else if(k==='red'){
  const c=e.rite.caster,packet=c?{...e,x:c[0],y:c[1],z:c[2],flightRise:e.y-c[1],flightLength:Math.max(.4,Math.hypot(e.x-c[0],e.z-c[2]))}:e;
  for(const side of [-1,1])needle(m,packet,side,age,c?Math.max(.4,Math.hypot(e.x-c[0],e.z-c[2])-.35):9,.12,paleGold);
  wheel(m,c?{...e,x:e.x-4.6*Math.sin(e.angle),z:e.z-4.6*Math.cos(e.angle)}:e,age);
 }else if(k==='yellow'){
  const c=e.rite.caster;
  sweptFeathers(m,c?{...e,x:c[0],y:c[1],z:c[2],flightRise:e.y-c[1],flightLength:Math.max(.4,Math.hypot(e.x-c[0],e.z-c[2]))}:e,age,c?Math.hypot(e.x-c[0],e.z-c[2]):undefined,e.rite.travelAngle,c?[e.x,e.y,e.z]:undefined);
 }else if(k==='blue'){
  matrix(m,e.rite.caster?{...e,x:e.x-3.575*Math.sin(e.angle),z:e.z-3.575*Math.cos(e.angle)}:e,age);
 }else if(k==='domain'){
  domainBoundary(m,e,age,a,domainClip);
 }else if(k==='oath'){
  oathRelease(m,e,age,7+n*1.9,8+n*2);
 }else if(k==='purity'){
  purityRelease(m,e,age,5);
 }else if(k==='ripple'){
  if(e.rite.domainChoice)domainChoice(m,e,age,3.6);else prayerRipple(m,e,age,3.6);
 }else if(k==='chaos'){
  chaosRite(m,e,age,7);

 }
}
// Familiar fantasy silhouettes, now with individually shaded crystal facets.
function crystal(m:Mesh,y:number,r:number,h:number,n:number){
 const color=[0xfff0d7,0xffcb91,0xf5a271,0xd78b6e,0xffce97,0xfff9e6];
 const a:Point=[0,y+h,0],b:Point=[0,y-h,0];
 for(let i=0;i<n;i++){
  const q=(i+.5)*TAU/n,z=(i+1.5)*TAU/n;
  const p:Point=[Math.cos(q)*r,y+h*.34,Math.sin(q)*r],p2:Point=[Math.cos(z)*r,y+h*.34,Math.sin(z)*r];
  const k:Point=[Math.cos(q)*r*.77,y-h*.39,Math.sin(q)*r*.77],k2:Point=[Math.cos(z)*r*.77,y-h*.39,Math.sin(z)*r*.77];
  const c=color[i%color.length],light=color[(i+1)%color.length];
  m.tri(a,p,p2,0xfff7dc,c,c);m.quad(p,k,k2,p2,c,light);m.tri(k,b,k2,c,0xffd29c,light);
 }
}
export function riteScepter(){
 const m=new Mesh();
 m.tube([0,-.17,0],[0,.85,0],.052,.063,0xf5d9bb,8,0x92768a);
 m.tube([0,-.16,0],[0,-.075,0],.063,.059,0xf9cd88,8,0xb38a5c);
 m.tube([0,.53,0],[0,.60,0],.073,.066,0xe8c38b,8,0xa48b60);
 m.tube([0,.71,0],[0,.94,0],.115,.051,0xffd58f,8,0xffecd4);
 for(const s of [-1,1]){
  const curve:Point[]=[[0,.73,0],[s*.17,.84,0],[s*.215,1.05,0],[s*.14,1.23,0],[s*.04,1.33,0]];
  for(let j=0;j<curve.length-1;j++)m.tube(curve[j],curve[j+1],.044-j*.008,.038-j*.008,j<2?0xf8c780:0xffe6be,6,0xc58b6a);
 }
 crystal(m,1.06,.142,.237,6);return m;
}
export function riteDrone(){
 const m=new Mesh();crystal(m,0,.112,.156,6);
 for(const s of [-1,1]){
  m.tube([s*.04,.045,0],[s*.135,.15,-.045],.033,.02,0xfff1de,6,0xd9b7a3);
  m.tube([s*.135,.15,-.045],[s*.19,.095,-.08],.02,.002,0xffefda,6,0xd9b7a3);
  m.tube([s*.038,-.045,0],[s*.13,-.14,.033],.027,.017,0xefdffd,6,0xc4a5b8);
  m.tube([s*.13,-.14,.033],[s*.1,-.215,.065],.017,.002,0xf4dddc,6,0xbca3b8);
 }
 m.tube([0,-.10,0],[0,-.215,-.025],.035,.004,0xffcf78,6);
 return m;
}
export function riteAura(){
 const m=new Mesh();
 for(let i=0;i<16;i++){
  const a=i*TAU/16,b=(i+1)*TAU/16;
  m.vertex([0,0,0],0xffedc4,.85);
  m.vertex([Math.cos(a),Math.sin(a),0],0xffca90,0);
  m.vertex([Math.cos(b),Math.sin(b),0],0xffca90,0);
 }
 return m;
}
