import { clamp, TAU } from './mesh';

export const smooth=(x:number)=>{const u=clamp(x);return u*u*(3-2*u);};
export const mixPose=(a:number,b:number,w:number)=>a+(b-a)*clamp(w);
export const phase01=(x:number)=>((x%1)+1)%1;
export const pulse=(u:number)=>Math.sin(Math.PI*clamp(u));

// Two-bone leg IK. y is down from the hip, z is forward.
export function legIK(y:number,z:number){
  const a=.25,b=.265;
  const d=clamp(Math.hypot(y,z),.045,a+b-.001);
  const target=Math.atan2(-z,Math.max(.001,y));
  const thigh=target-Math.acos(clamp((a*a+d*d-b*b)/(2*a*d),-1,1));
  const knee=Math.PI-Math.acos(clamp((a*a+b*b-d*d)/(2*a*b),-1,1));
  return {thigh,knee,ankle:-(thigh+knee)};
}
export function gaitFoot(stride:number,side:number,speed:number,hipHeight:number){
  const phase=phase01(stride/TAU+(side===1?.5:0));
  const move=smooth(speed/2.5),run=smooth((speed-4.8)/4);
  const length=(.18+.09*run)*move;
  const stance=.60-.09*run;
  let z:number,lift=0,ankle=0;
  if(phase<stance){
    const u=phase/stance;
    z=length*(1-2*u);
    ankle=.12*Math.sin(u*Math.PI*2)*move;
  }else{
    const u=(phase-stance)/(1-stance);
    z=length*(-1+2*smooth(u));
    lift=(.10+.13*run)*pulse(u)*move;
    ankle=-.23*pulse(u)*move;
  }
  const r=legIK(hipHeight-.105-lift,z);
  return {...r,ankle:r.ankle+ankle,phase,lift,z};
}
export function blink(t:number,hero:number){
  const phase=phase01((t+hero*.8)/3.7);
  const p=Math.abs(phase-.83);
  return .11+.89*smooth(p/.028);
}
export function combatPose(combo:number,u:number){
  const anticipation=u<.17?smooth(u/.17):1-smooth((u-.17)/.28);
  const strike=smooth((u-.12)/.5),envelope=smooth(u/.12)*(1-smooth((u-.78)/.22));
  const side=combo===2?-1:1;
  return {anticipation,strike,envelope,side,lift:pulse(u)*(combo===3?1.05:.60)};
}

// Gameplay hits keep their original windows. A visual follow-through and landing
// may continue afterwards, and can blend into another hit or a locomotion pose.
export const attackDuration=(combo:number)=>combo===4?.94:combo===3?1.18:combo===2?.77:.66;
// Only an explicitly buffered next attack can enter during follow-through.
// These absolute windows begin after the hit and important crossing/landing
// poses. In particular combo 3 closes its gates at about .98s from start.
export const attackChainAt=(combo:number)=>combo===4?.79:combo===3?1.005:combo===2?.62:.52;
// Control begins during the last planted-foot interval, then reaches
// normal locomotion in .14 seconds instead of snapping to full velocity.
export const attackReturnScale=(age:number)=>.28+.72*smooth((age+.06)/.20);

export const attackImpactPhase=(combo:number)=>combo===4?.59:combo===3?.48:.45;
// Authored on the same normalized clock as gameplay. Positive travel is to
// camera right, positive depth is along the target bearing. Angular channels
// are radians around the hip, chest and actual sword grip, respectively.
type MotionKey=readonly [phase:number,side:number,depth:number,lift:number,
  yaw:number,bank:number,lean:number,bearing:number,elevation:number,twist:number];
const origin:MotionKey=[0,0,0,0,0,0,0,0,0,0];
const strokes:readonly MotionKey[][]=[
  [origin,
    [.21,-.19,-.12,.025,.59,-.06,-.16,1.58,-.26,.19],
    [.33,-.08,-.06,.14,.77,-.18,.06,1.36,-.37,.08],
    [.47,.85,.66,.45,-.58,.11,.44,-.45,.25,1.37],
    [.57,1.48,.89,.53,-1.03,.22,.21,-1.42,.51,1.56],
    [.72,1.48,.77,.41,-.92,.17,.04,-1.68,.17,1.54],
    [1,.38,.34,.18,-.43,.04,.11,-1.59,-.16,.52]],
  [origin,
    [.23,.23,-.07,.06,-.79,.16,.13,-1.66,-.28,1.21],
    [.34,.06,.02,.22,-.58,.17,-.05,-1.23,.12,1.07],
    [.46,-.99,.64,.65,.76,-.22,.19,.64,.80,.63],
    [.55,-1.75,.95,.79,1.31,-.34,.27,1.56,.91,.39],
    [.68,-1.82,.81,.62,.48,-.10,.32,-.09,-.42,1.72],
    [.74,-1.70,.69,.50,-.39,.14,.28,-1.12,-.11,1.61],
    [1,-.38,.36,.19,-.25,.04,.06,-1.38,.29,.80]],
  [origin,
    [.07,-.41,-.10,.13,.43,-.27,.28,-1.08,.32,1.26],
    [.17,-3.30,.16,.63,.57,-1.08,.35,-1.45,.51,1.41],
    [.25,-3.48,.35,.72,.21,-.86,.11,-1.29,.29,.74],
    [.286,-3.03,.56,.52,-.47,.05,.43,-1.11,.02,.50],
    [.365,.12,.96,.62,-.54,1.10,.46,1.19,.25,1.48],
    [.455,3.53,.61,.89,-.40,1.08,.17,1.58,.56,1.23],
    [.54,3.73,.34,.78,-.16,.61,.17,1.36,.41,.69],
    [.65,3.22,.01,.46,.74,-.39,.30,.67,-.29,.42],
    [.72,2.38,-.16,.50,.96,-.45,.39,.39,-.25,.82],
    [.84,.16,.54,.73,.11,-.11,-.14,-1.32,.37,1.14],
    [.91,-.14,.65,.52,-.61,.14,-.12,-1.58,.63,.87],
    [1,0,.49,.21,-.24,.07,.07,-1.44,.32,.54]],
  [origin,
    [.13,.52,-.28,.34,-.43,.13,-.09,-1.28,.36,.26],
    [.32,.56,-.39,.90,-.88,.18,-.28,-.43,1.30,.14],
    [.49,.14,.05,1.14,-.65,.03,-.21,.17,1.50,.11],
    [.60,-.41,.84,.82,.39,-.14,.33,-.08,-.28,1.16],
    [.67,-.58,1.06,.73,.43,-.07,.23,-.52,.32,1.12],
    [.76,-.61,1.01,.59,.22,-.03,.10,-.92,.94,.87],
    [1,-.24,.53,.27,.07,0,.02,-1.52,1.12,.52]]
];

// Shape-preserving Hermite tangents. Stop on a planted foot or a reversal,
// retain velocity through a pass and stay within the authored reach.
export function strokeMotion(combo:number,phase:number){
  const samples=strokes[combo-1]??strokes[0];
  const u=clamp(phase);
  let i=0;
  while(i<samples.length-2&&u>samples[i+1][0])i++;
  const a=samples[i],b=samples[i+1],p=samples[Math.max(0,i-1)],q=samples[Math.min(samples.length-1,i+2)];
  const dt=b[0]-a[0],x=(u-a[0])/dt,xx=x*x;
  const tangent=(a:number,b:number)=>a*b<=0?0:2*a*b/(a+b);
  const channel=(k:number)=>{
    const v=(b[k]-a[k])/dt;
    const enter=tangent(v,(a[k]-p[k])/Math.max(a[0]-p[0],.001));
    const leave=tangent(v,(q[k]-b[k])/Math.max(q[0]-b[0],.001));
    return a[k]+(b[k]-a[k])*xx*(3-2*x)+dt*x*(1-x)*(enter*(1-x)-leave*x);
  };
  return {lateral:channel(1),depth:channel(2),lift:channel(3),yaw:channel(4),
    bank:channel(5),lean:channel(6),bearing:channel(7),elevation:channel(8),twist:channel(9)};
}

// Choreograph the weapon arm independently of body movement. These are
// explicit joint poses (not a mesh pasted onto the screen). All are
// evaluated on the attack clock, so the blade's path and hit align.
type ArmKey=readonly [number,number,number,number,number,number,number,number];
const guard:ArmKey=[0,-.32,-.12,.32,-.40,1.02,-1.04,.12];
const weaponKeys:readonly ArmKey[][]=[
  [guard,[.20,-1.34,.68,1.19,-.72,.92,-.42,.48],[.36,-1.82,.83,1.35,-.28,.47,-.66,.35],[.48,-1.28,-.85,.10,-.14,.28,1.04,-.48],[.70,-.65,-.55,-.24,-.60,1.05,1.14,-.27],[1,-.30,-.10,.36,-.38,1.02,-1.04,.12]],
  [guard,[.19,-.48,-.84,-.16,-.90,1.44,.95,-.42],[.34,-1.20,-.55,.09,-.30,1.02,.52,-.30],[.46,-1.80,.70,1.15,-.21,.25,-.87,.32],[.65,-2.16,.22,.71,-.42,1.38,-.55,.22],[.80,-.92,.36,.78,-.60,.92,-.22,.13],[1,-.30,-.10,.36,-.38,1.02,-1.04,.12]],
  [guard,[.16,-1.48,-.56,.74,-.62,1.05,-.38,.50],[.35,-1.08,-.92,1.44,-.22,.78,-.80,.69],[.48,-1.42,.52,1.48,-.24,1.26,-.32,-.20],[.65,-.84,.85,1.17,-.50,.66,.42,-.49],[.84,-1.08,.12,.87,-.56,1.05,-.58,.15],[1,-.30,-.10,.36,-.38,1.02,-1.04,.12]],
  [guard,[.24,-2.56,.21,.56,-.63,2.38,-.25,.12],[.45,-2.82,-.18,.38,-.22,2.75,-.24,.04],[.61,-1.22,-.66,.57,-.20,.26,.72,-.36],[.74,-1.39,-.16,.40,-.44,1.60,.15,-.08],[1,-.30,-.10,.36,-.38,1.02,-1.04,.12]]
];
function weaponPose(combo:number,u:number){
  const keys=weaponKeys[combo-1]??weaponKeys[0];let i=0;
  while(i<keys.length-2&&u>keys[i+1][0])i++;
  const A=keys[i],B=keys[i+1],before=keys[Math.max(0,i-1)],after=keys[Math.min(keys.length-1,i+2)];
  const dt=B[0]-A[0],v=clamp((u-A[0])/dt),v2=v*v,v3=v2*v;
  const h00=2*v3-3*v2+1,h10=v3-2*v2+v,h01=-2*v3+3*v2,h11=v3-v2;
  const key=(k:number)=>{
    const ta=(B[k]-before[k])/Math.max(.001,B[0]-before[0])*dt*.70,tb=(after[k]-A[k])/Math.max(.001,after[0]-A[0])*dt*.70;
    return h00*A[k]+h10*ta+h01*B[k]+h11*tb;
  };
  return {armX:key(1),armY:key(2),armZ:key(3),armElbow:key(4),bladePitch:key(5),bladeRoll:key(6),bladeYaw:key(7)};
}
// The lighter strokes have different foot silhouettes rather than one
// generic airborne crouch. The leading leg lengthens through the cut,
// the trailing knee folds, then the second stroke exchanges them. These
// channels join the same animator blend as the sword, including cancellation.
type LegKey=readonly [number,number,number,number,number,number,number,number,number];
const legGuard:LegKey=[0,-.17,.31,-.08,-.06,.12,.28,-.05,.06];
const lightLegKeys:readonly LegKey[][]=[
  [legGuard,[.20,-.35,.61,-.12,-.16,-.26,.52,-.08,.14],
    [.34,-.16,.83,-.17,-.23,-.52,.40,-.12,.13],
    [.48,.47,.77,-.32,-.24,-.31,.16,-.12,.09],
    [.61,.65,.59,-.34,-.19,-.12,.13,-.09,.065],
    [.77,.27,.54,-.22,-.13,-.20,.31,-.09,.16],
    [1,-.16,.32,-.08,-.06,.10,.27,-.05,.06]],
  [legGuard,[.21,-.51,.45,-.11,-.14,.18,.77,-.19,.25],
    [.35,-.65,.33,-.12,-.10,.36,.91,-.25,.25],
    [.47,-.36,.15,-.14,-.09,.55,.72,-.32,.22],
    [.61,-.07,.23,-.12,-.10,.68,.59,-.28,.19],
    [.72,.33,.56,-.18,-.21,-.36,.29,-.10,.12],
    [.84,.14,.53,-.17,-.13,-.18,.36,-.10,.09],
    [1,-.17,.31,-.08,-.06,.12,.28,-.05,.06]]
];
export function lightLegPose(combo:number,u:number){
  const valid=combo===1||combo===2;
  const keys=lightLegKeys[combo===2?1:0];let i=0;
  while(i<keys.length-2&&u>keys[i+1][0])i++;
  const A=keys[i],B=keys[i+1],v=smooth((u-A[0])/(B[0]-A[0]));
  const key=(k:number)=>mixPose(A[k],B[k],v);
  return {legBlend:valid?1:0,leftThigh:key(1),leftKnee:key(2),leftAnkle:key(3),leftRoll:key(4),
    rightThigh:key(5),rightKnee:key(6),rightAnkle:key(7),rightRoll:key(8)};
}

// The free hand participates in the choreography independently of the
// sword. Close to the chest before acceleration, open as the first cut
// finishes; on the second strike recover and extend on the opposite beat.
type FreeArmKey=readonly [number,number,number,number,number];
const freeGuard:FreeArmKey=[0,-.34,-.16,-.25,-.34];
const freeKeys:readonly FreeArmKey[][]=[
  [freeGuard,[.19,-1.15,.42,-.19,-1.16],[.34,-1.32,.37,.09,-.96],
    [.48,-.62,-.54,-1.10,-.31],[.63,-.31,-.62,-1.38,-.18],
    [.78,-.44,-.28,-.85,-.37],[1,-.34,-.16,-.25,-.34]],
  [freeGuard,[.20,-.77,-.32,-1.03,-.57],[.34,-1.28,.34,-.05,-1.11],
    [.46,-.91,.56,-.22,-.82],[.62,-.42,-.68,-1.35,-.28],
    [.75,-.72,-.39,-.89,-.43],[1,-.34,-.16,-.25,-.34]]
];
export function freeArmPose(combo:number,u:number){
  const valid=combo===1||combo===2,keys=freeKeys[combo===2?1:0];let i=0;
  while(i<keys.length-2&&u>keys[i+1][0])i++;
  const A=keys[i],B=keys[i+1],v=smooth((u-A[0])/(B[0]-A[0]));
  const key=(k:number)=>mixPose(A[k],B[k],v);
  return {freeBlend:valid?1:0,freeX:key(1),freeY:key(2),freeZ:key(3),freeElbow:key(4)};
}

export type AttackCue={
  weight:number;lift:number;anticipation:number;strike:number;side:number;
  heavy:number;phase:number;yaw:number;roll:number;lean:number;settle:number;
  sword:number;camera:number;impact:number;
  bearing:number;elevation:number;twist:number;guide:number;
  armX:number;armY:number;armZ:number;armElbow:number;bladePitch:number;bladeRoll:number;bladeYaw:number;
  freeBlend:number;freeX:number;freeY:number;freeZ:number;freeElbow:number;
  legBlend:number;leftThigh:number;leftKnee:number;leftAnkle:number;leftRoll:number;rightThigh:number;rightKnee:number;rightAnkle:number;rightRoll:number;
};
const idleCue=():AttackCue=>({weight:0,lift:0,anticipation:0,strike:0,side:1,heavy:0,phase:0,yaw:0,roll:0,lean:0,settle:0,sword:0,camera:0,impact:0,bearing:0,elevation:0,twist:0,guide:0,...weaponPose(1,0),...lightLegPose(0,0),...freeArmPose(0,0)});
export function attackCue(combo:number,elapsed:number):AttackCue{
  if(combo<1||combo>4||elapsed<0)return idleCue();
  const dur=attackDuration(combo);
  const recovery=combo>=3?.54:.44;
  if(elapsed>=dur+recovery)return idleCue();
  const side=combo%2===0?-1:1,heavy=combo===4?1:0;
  const u=clamp(elapsed/dur),r=clamp((elapsed-dur)/recovery);
  const motion=strokeMotion(combo,u);
  const settleOut=1-smooth(r);
  const lift=motion.lift*(1-smooth(r/.64));
  const weight=smooth(u/(combo===3?.115:.135))*settleOut;
  const anticipation=smooth(u/.21)*(1-smooth((u-.26)/.17));
  const strike=smooth((u-.32)/.20);
  const yaw=motion.yaw*settleOut;
  const roll=motion.bank*settleOut,lean=motion.lean*settleOut;
  const settle=heavy?.42*smooth((r-.41)/.20)*(1-smooth((r-.64)/.36)):
    .51*smooth((r-.32)/.22)*(1-smooth((r-.54)/.45));
  const {bearing,elevation,twist}=motion;
  const guide=smooth((u-.035)/(combo===3?.11:.19))*(1-smooth(r/.76));
  const sword=smooth(u/.12)*(1-smooth((r-.12)/.65));
  const impact=Math.exp(-((u-attackImpactPhase(combo))**2)/.006)*(r===0?1:0);
  return {weight,lift,anticipation,strike,side,heavy,phase:u,yaw,roll,lean,settle,sword,camera:(combo===4?2.61:combo===3?2.36:.52)*weight,impact,bearing,elevation,twist,guide,...weaponPose(combo,u),...lightLegPose(combo,u),...freeArmPose(combo,u)};
}
function cueBlend(a:AttackCue,b:AttackCue,w:number):AttackCue{
  const c={...b};
  for(const key of Object.keys(c) as (keyof AttackCue)[])c[key]=mixPose(a[key],b[key],w);
  // Yaw lives on a circle; avoid a 360° snap when chaining or cancelling.
  const delta=Math.atan2(Math.sin(b.yaw-a.yaw),Math.cos(b.yaw-a.yaw));
  c.yaw=a.yaw+delta*clamp(w);
  return c;
}
export class CombatAnimator{
  private key=-Infinity;
  private blocked=-Infinity;
  private changed=-Infinity;
  private lastTime=-Infinity;
  private from=idleCue();
  current=idleCue();
  reset(){this.key=this.blocked=this.changed=this.lastTime=-Infinity;this.from=idleCue();this.current=idleCue();}
  sample(t:number,lastAttack:number,combo:number,cancel:boolean){
    if(t<this.lastTime)this.reset();
    this.lastTime=t;
    if(cancel)this.blocked=lastAttack;
    const valid=lastAttack!==this.blocked&&combo>0;
    const key=valid?lastAttack:-Infinity;
    if(key!==this.key){
      this.from={...this.current};this.key=key;this.changed=t;
    }
    const target=valid?attackCue(combo,t-lastAttack):idleCue();
    const blend=valid?(combo===3?.087:this.from.weight>.12?.082:.115):.139;
    const progress=smooth((t-this.changed)/blend);
    this.current=cueBlend(this.from,target,progress);
    if(!valid&&progress>=1)this.current=idleCue();
    return this.current;
  }
}

// A very short physical camera recoil. It is not randomized shake:
 // the initial kick follows the sword direction, then smoothly settles.
export function cameraImpactCue(age:number,strength:number,vertical=false){
  if(age<0||age>=.30)return {kick:0,lift:0,roll:0,zoom:0};
  const u=age/.30,attack=smooth(age/.035),decay=Math.pow(1-u,2.0);
  const primary=attack*decay,returning=Math.sin(u*Math.PI*2)*primary;
  return {kick:strength*(vertical?.32:1)*primary,lift:strength*(vertical?1.18:.21)*returning,
    roll:strength*(vertical?.015:.15)*returning,zoom:strength*.20*primary};
}
export const ULT_DURATION=6.05;
export const ULT_IMPACT=4.25;
// All phases use one continuous timeline, including the final return to idle.
export function ultimateCue(elapsed:number){
  const u=clamp(elapsed/ULT_DURATION);
  const ready=smooth(elapsed/.46)*(1-smooth((elapsed-2.43)/.28));
  const cut=smooth((elapsed-2.47)/.22);
  const out=1-smooth((elapsed-5.22)/.83);
  const weight=smooth(elapsed/.22)*out;
  const lift=(.68*smooth(elapsed/1.1)+.075*Math.sin(elapsed*3.1))*smooth(elapsed/.24)*(1-smooth((elapsed-2.96)/.46));
  return {ready,cut,weight,lift,orbit:weight,hit:Math.exp(-((elapsed-ULT_IMPACT-.09)**2)/.032),u};
}


// A wind-assisted takeoff, independent of whether the player later dives.
// First the feet stretch down and the blade trails; the rear knee then
// folds into the apex. All channels fade before the ordinary fall pose.
export function takeoffPose(age:number){
  const weight=age>=0?smooth(age/.10)*(1-smooth((age-.37)/.22)):0;
  const gather=smooth((age-.13)/.24);
  return {weight,leftThigh:-.12-.19*gather,leftKnee:.19+.13*gather,
    rightThigh:.13-.54*gather,rightKnee:.31+.55*gather,
    leftAnkle:-.08-.04*gather,rightAnkle:-.10-.16*gather,
    freeX:-.24-.29*gather,freeY:-.36+.19*gather,freeZ:-1.22+.13*gather,freeElbow:-.24-.20*gather,
    armX:-.12-.34*gather,armY:.18-.27*gather,armZ:.47+.18*gather,armElbow:-.31-.23*gather,
    bearing:2.08-.52*gather,elevation:-.99+1.66*gather,twist:.54+.27*gather};
}
// Spin about the hips, tuck into the second quarter-turn, then straighten
// the legs and drive the sword down as the fall accelerates. Once grounded,
// the same values feed a short asymmetric landing before control returns.
export function divePose(active:boolean,time:number,landAge:number){
  const u=active?smooth(time/.32):1;
  const landing=active?0:1-smooth((landAge-.105)/.24);
  const weight=active?smooth(time/.069):landing;
  const tuck=active?pulse(u)**1.35:0;
  const down=active?smooth((time-.151)/.146):landing;
  const plant=active?0:landing*smooth(landAge/.072);
  const twist=active?Math.sin(u*TAU):0;
  const roll=(active?TAU*u:0)+.16*twist-.13*down;
  const bank=active?-.61*tuck+.34*twist:.54*plant;
  const lean=(active?.22*weight+.43*tuck+.20*down:.49*landing+.35*plant);
  const spin=smooth((time-.034)/.242);
  const elevation=active?.55+.68*Math.sin(spin*Math.PI)-1.96*spin:-.26;
  const bearing=active?1.54-1.11*down: .43+1.12*plant;
  const camera=active?smooth(time/.16):1-smooth(landAge/.40);
  return {weight,landing,tuck,down,plant,twist,roll,bank,lean,elevation,bearing,camera};
}

// A landing begins at the last actual airborne leg pose. Ease through a
// split-foot, shallow compression instead of switching briefly to idle IK
// and only then bending the knees. The physical contact time is not changed.
export function diveLandingLegCue(time:number,age:number,side:number){
  const contact=divePose(true,time,0);
  const thigh=-.55+side*.34+.47*contact.down-1.10*contact.tuck;
  const knee=1.06-.77*contact.down+.79*contact.tuck;
  const spring=legIK(.44,side===1?-.18:.16);
  const settle=smooth(age/.087);
  const weight=age>=0?1-smooth((age-.105)/.24):0;
  return {weight,thigh:mixPose(thigh,spring.thigh,settle),knee:mixPose(knee,spring.knee,settle),
    ankle:mixPose(-knee*.35,spring.ankle,settle),
    roll:mixPose(side*(.12+.22*contact.down-.13*contact.tuck),side*.085,settle)};
}
// For a genuine recall, the free hand gathers the airborne echoes, then
// releases them outward. This is additive presentation after landing, not
// an extra action lock, and gives way immediately to player movement.
export function recallFinishCue(age:number,count:number,pace:number){
  const valid=age>=0&&count>0&&age<.67;
  const weight=valid?smooth((age-.05)/.145)*(1-smooth((age-.41)/.26))*
    (.78+.07*clamp(count,1,3))*(1-smooth(pace/1.8)):0;
  const open=smooth((age-.225)/.18);
  return {weight,open};
}

// Single right-hand sword. Wrist changes follow anticipation, slash, and
// settling phases without switching hands or teleporting the grip.
export function swordWrist(_combo:number,cue:AttackCue,castWeight:number,castReady:number,castCut:number,plunge:boolean,moving:number){
  // Combo target poses are blended by CombatAnimator, not switched
  // abruptly when the player queues the next attack.
  let pitch=mixPose(1.02+.18*moving,cue.bladePitch,cue.weight);
  let roll=mixPose(-1.04,cue.bladeRoll,cue.weight);
  let yaw=mixPose(.12,cue.bladeYaw,cue.weight);
  if(plunge){pitch=2.88;roll=-.24;yaw=.0;}
  pitch=mixPose(pitch,2.80*castReady+.70*castCut,castWeight);
  roll=mixPose(roll,-.27-.24*castReady+.48*castCut,castWeight);
  yaw=mixPose(yaw,.12-.25*castReady+.37*castCut,castWeight);
  return {pitch,roll,yaw};
}

// The seal gesture is timed to the real skill impact at .63 s. The
// preparatory rise, decisive release, recoil and landing are separate.
export function sealCastCue(elapsed:number){
  const t=clamp(elapsed,0,1.28);
  const weight=smooth(t/.17)*(1-smooth((t-.85)/.43));
  const gather=smooth((t-.045)/.31)*(1-smooth((t-.43)/.20));
  const release=smooth((t-.43)/.20);
  const recoil=smooth((t-.56)/.12)*(1-smooth((t-.73)/.32));
  const lift=.82*smooth((t-.10)/.36)*(1-smooth((t-.64)/.48));
  const tuck=smooth((t-.14)/.28)*(1-smooth((t-.64)/.40));
  return {weight,gather,release,recoil,lift,tuck,
    lean:(-.30*gather+.36*recoil)*weight,
    yaw:(-.48*gather+.46*release)*weight,
    roll:(-.16*gather+.18*recoil)*weight,
    bearing:.82-.97*release,elevation:1.13-1.42*release,twist:.24+.99*release};
}

// Charged thrust: a readable draw-back, advancing cut, then recoil into
// a planted stance. Elapsed seconds are anchored to the real .525s hit.
export function chargedThrustCue(elapsed:number){
  const t=clamp(elapsed,0,1.05);
  const weight=smooth(t/.13)*(1-smooth((t-.72)/.33));
  const wind=smooth(t/.26)*(1-smooth((t-.29)/.22));
  const release=smooth((t-.29)/.235);
  const follow=smooth((t-.525)/.12)*(1-smooth((t-.69)/.27));
  const lunge=smooth((t-.24)/.28)*(1-smooth((t-.66)/.39));
  // A distinct, purely visual suspension during and after the cut.
  // The actual grounded collision, target and damage clock stay fixed.
  const suspension=smooth((t-.30)/.225)*(1-smooth((t-.65)/.30));
  const lift=.12*wind+.11*lunge+.24*suspension;
  return {weight,wind,release,follow,lunge,lift,suspension,
    yaw:(-.76*wind+.37*release+.30*follow)*weight,
    lean:(-.24*wind+.52*lunge-.17*follow)*weight,
    roll:(-.22*wind+.27*lunge)*weight,
    bearing:1.75-1.80*release-.86*follow,
    elevation:.43-.26*release+.12*follow,
    twist:-.48+1.10*release+.27*follow};
}
