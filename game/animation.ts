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
// The preparatory wrist sweep is not a second damaging slash. Retain a
// faint tip trace while winding up, then concentrate the wake on the
// actual blade acceleration and dissolve it during the return to guard.
export function lightTrailWeight(combo:number,elapsed:number){
  if(combo!==1&&combo!==2)return 1;
  const u=clamp(elapsed/attackDuration(combo));
  const windup=smooth((u-.20)/.19);
  const settle=1-smooth((u-(combo===2?.73:.64))/.22);
  return .10+.90*windup*settle;
}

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
  [guard,[.19,-.48,-.84,-.16,-.90,1.44,.95,-.42],[.34,-1.20,-.55,.09,-.30,1.02,.52,-.30],[.46,-1.80,.70,1.15,-.21,.25,-.87,.32],[.65,-2.16,.22,.71,-.42,1.38,-.55,.22],[.73,-2.03,.12,.58,-.35,1.35,-.52,.20],[.86,-.76,.29,.68,-.52,.96,-.31,.13],[1,-.30,-.10,.36,-.38,1.02,-1.04,.12]],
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
    [.48,.46,.70,-.34,-.18,-.21,.075,.19,.055],
    [.61,.49,.52,-.30,-.15,-.13,.065,.22,.045],
    [.77,.16,.29,-.12,-.055,-.15,.18,.07,.045],
    [.90,-.07,.24,-.05,-.045,.04,.22,-.04,.05],
    [1,-.16,.32,-.08,-.06,.10,.27,-.05,.06]],
  [legGuard,[.21,-.51,.45,-.11,-.14,.18,.77,-.19,.25],
    [.35,-.65,.33,-.12,-.10,.36,.91,-.25,.25],
    [.47,-.21,.075,.20,-.055,.51,.73,-.37,.17],
    [.61,-.10,.075,.22,-.06,.50,.53,-.30,.15],
    [.72,.07,.26,-.07,-.055,-.19,.25,.03,.065],
    [.84,-.05,.21,-.05,-.045,.09,.28,-.08,.06],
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

// The paired apertures are two distinct airborne passes. The leg pose
// follows the authored stroke clock, not the sign of the instantaneous
// hip bank: a reversal must first collect the trailing foot, then extend
// the opposite leg, and finally recover below the hips.
const gateLegKeys:readonly LegKey[]=[
  legGuard,
  [.075,-.48,.65,-.13,-.09,-.45,.78,-.19,.12],
  [.17,.32,.11,.21,-.055,-1.06,1.18,-.25,.25],
  [.23,.43,.075,.22,-.065,-.88,1.05,-.21,.19],
  [.286,.05,.52,-.09,-.075,-.72,1.06,-.30,.16],
  [.325,-.67,1.05,-.28,-.12,-.28,.63,-.20,.12],
  [.365,-1.06,1.12,-.26,-.22,.08,.28,.13,.09],
  [.455,-1.13,1.19,-.28,-.23,.43,.075,.24,.055],
  [.54,-.74,.94,-.21,-.19,.39,.13,.20,.08],
  [.65,-.27,.63,-.12,-.15,.16,.29,.12,.08],
  [.72,-.16,.60,-.16,-.09,-.42,.74,-.11,.15],
  [.84,-.23,.31,.05,-.065,.16,.44,-.13,.09],
  [.91,-.22,.28,-.02,-.05,-.04,.37,-.09,.06],
  [1,-.17,.31,-.08,-.06,.12,.28,-.05,.06]
];
export function gateLegPose(u:number){
  const keys=gateLegKeys;let i=0;
  while(i<keys.length-2&&u>keys[i+1][0])i++;
  const A=keys[i],B=keys[i+1],v=smooth((u-A[0])/(B[0]-A[0]));
  const key=(k:number)=>mixPose(A[k],B[k],v);
  return {legBlend:1,leftThigh:key(1),leftKnee:key(2),leftAnkle:key(3),leftRoll:key(4),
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
    [.75,-.38,-.39,-.89,-.31],[.88,-.43,-.22,-.47,-.43],[1,-.34,-.16,-.25,-.34]],
  // The crossing gate stroke has its own balancing arm motion. Fold
  // toward the chest when reversing direction, extend through the
  // opposite aperture, then soften into the suspended central pose.
  [freeGuard,[.14,-.38,-.50,-1.26,-.37],[.25,-.94,.37,-.34,-1.08],
    [.36,-1.21,.56,-.10,-1.16],[.49,-.40,-.66,-1.48,-.22],
    [.62,-.82,-.26,-.94,-.49],[.76,-1.12,.39,-.38,-.87],
    [.88,-.43,-.40,-1.02,-.26],[1,-.34,-.16,-.25,-.34]],
  // The prism is a suspended release, not a second sideways lunge.
  // The unarmed hand opens below the raised weapon, presses down with
  // the descending plane, then drops naturally while the body hovers.
  [freeGuard,[.18,-.94,.32,-.53,-.90],[.36,-1.63,.18,-.74,-.45],
    [.50,-1.38,-.28,-1.13,-.25],[.64,-.39,-.54,-1.07,-.24],
    [.78,-.19,-.19,-.76,-.22],[1,-.34,-.16,-.25,-.34]]
];
// The fourth strike ascends in a gathered one-foot pose, unfolds into
// a narrow pointed hover, and opens both arms only after the actual cut.
// This is an actor-space presentation cue; travel and strike clock are
// still authored by strokeMotion/attackImpactPhase.
export function prismHoverPose(phase:number){
  const u=clamp(phase),gather=smooth((u-.12)/.16)*(1-smooth((u-.40)/.20));
  const release=smooth((u-.42)/.24),open=smooth((u-.59)/.13)*(.60+.40*(1-smooth((u-.87)/.13)));
  const fall=smooth((u-.81)/.19);
  return {gather,release,open,
    leftThigh:-.14-.31*gather+.12*release,leftKnee:.19+.61*gather+.11*fall,
    leftAnkle:.11+.09*gather-.15*fall,leftRoll:.08+.13*gather-.06*fall,
    rightThigh:.04-.17*gather-.09*release,rightKnee:.13+.08*gather+.11*fall,
    rightAnkle:.15+.055*release-.15*fall,rightRoll:-.14+.025*release+.08*fall};
}
export function freeArmPose(combo:number,u:number){
  const valid=combo>=1&&combo<=4,keys=freeKeys[valid?combo-1:0];let i=0;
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
  const roll=motion.bank*settleOut;
  // The light pair should finish in a poised, upright stance. Keep the
  // authored travel, camera and strike arc; soften only the chest lean as
  // the legs collect beneath the hips and the second sword arm stays high.
  const lightPoise=combo<=2?smooth((u-.51)/.22)*(1-smooth((u-.87)/.13)):0;
  const lean=mixPose(motion.lean,.045,lightPoise*.85)*settleOut;
  const settle=heavy?.42*smooth((r-.41)/.20)*(1-smooth((r-.64)/.36)):
    .51*smooth((r-.32)/.22)*(1-smooth((r-.54)/.45));
  const {bearing,elevation,twist}=motion;
  const guide=smooth((u-.035)/(combo===3?.11:.19))*(1-smooth(r/.76));
  const sword=smooth(u/.12)*(1-smooth((r-.12)/.65));
  const impact=Math.exp(-((u-attackImpactPhase(combo))**2)/.006)*(r===0?1:0);
  return {weight,lift,anticipation,strike,side,heavy,phase:u,yaw,roll,lean,settle,sword,camera:(combo===4?2.61:combo===3?2.36:.52)*weight,impact,bearing,elevation,twist,guide,...weaponPose(combo,u),...(combo===3?gateLegPose(u):lightLegPose(combo,u)),...freeArmPose(combo,u)};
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
function diveAirPose(time:number){
  const u=smooth(time/.32);
  const weight=smooth(time/.069);
  const tuck=pulse(u)**1.35;
  const down=smooth((time-.151)/.146);
  const twist=Math.sin(u*TAU);
  const roll=TAU*u+.16*twist-.13*down;
  const bank=-.61*tuck+.34*twist;
  const lean=.22*weight+.43*tuck+.20*down;
  const spin=smooth((time-.034)/.242);
  const elevation=.55+.68*Math.sin(spin*Math.PI)-1.96*spin;
  const bearing=1.54-1.11*down;
  const camera=smooth(time/.16);
  return {weight,landing:0,tuck,down,plant:0,twist,roll,bank,lean,elevation,bearing,camera};
}
export function divePose(active:boolean,time:number,landAge:number){
  if(active)return diveAirPose(time);
  // The actual flight can end early on a short hop or raised terrain.
  // Carry the final airborne orientation into the landing, rather than
  // snapping to a finished full turn and a new sword angle on contact.
  if(landAge<0||landAge>=.40)return {weight:0,landing:0,tuck:0,down:0,plant:0,twist:0,roll:0,bank:0,lean:0,elevation:-.26,bearing:.43,camera:0};
  const contact=diveAirPose(time);
  const weight=1-smooth((landAge-.105)/.24);
  const settle=smooth(landAge/.115),plant=weight*smooth(landAge/.095);
  const contactRoll=Math.atan2(Math.sin(contact.roll),Math.cos(contact.roll));
  const down=mixPose(contact.down,1,settle)*weight;
  return {weight,landing:weight,tuck:contact.tuck*(1-settle)*weight,down,plant,twist:0,
    roll:mixPose(contactRoll,-.13,settle)*weight,
    bank:mixPose(contact.bank,.54*plant,settle)*weight,
    lean:mixPose(contact.lean,.49+.35*plant,settle)*weight,
    elevation:mixPose(contact.elevation,-.26,settle),
    bearing:mixPose(contact.bearing,.43+1.12*plant,settle),
    camera:1-smooth(landAge/.40)};
}

// During the airborne turn, the front foot points along the descent
// while the other knee folds behind. This asymmetric silhouette returns
// to the established two-foot contact pose before the impact.
export function diveAirAccent(time:number){
  return smooth((time-.025)/.07)*(1-smooth((time-.145)/.095));
}
export function diveAirLegCue(time:number,side:number){
  const contact=diveAirPose(time),accent=diveAirAccent(time),lead=side===1;
  const thigh=-.55+side*.34+.47*contact.down-1.10*contact.tuck;
  const knee=1.06-.77*contact.down+.79*contact.tuck;
  const roll=side*(.12+.22*contact.down-.13*contact.tuck);
  return {thigh:mixPose(thigh,lead?-.36:-1.38,accent*.90),
    knee:mixPose(knee,lead?.14:1.55,accent*.92),
    ankle:mixPose(-knee*.35,lead?.22:-.34,accent),
    roll:mixPose(roll,lead?-.07:.19,accent)};
}
// A landing begins at the last actual airborne leg pose. Ease through a
// split-foot, shallow compression instead of switching briefly to idle IK
// and only then bending the knees. The physical contact time is not changed.
export function diveLandingLegCue(time:number,age:number,side:number){
  const contact=diveAirLegCue(time,side);
  const spring=legIK(.44,side===1?-.18:.16);
  const settle=smooth(age/.087);
  const weight=age>=0?1-smooth((age-.105)/.24):0;
  return {weight,thigh:mixPose(contact.thigh,spring.thigh,settle),knee:mixPose(contact.knee,spring.knee,settle),
    ankle:mixPose(contact.ankle,spring.ankle,settle),
    roll:mixPose(contact.roll,side*.085,settle)};
}
// For a genuine recall, the free hand gathers the airborne echoes, then
// releases them outward. This is additive presentation after landing, not
// an extra action lock, and gives way immediately to player movement.
export function recallFinishCue(age:number,count:number,pace:number){
  const valid=age>=0&&count>0&&age<.67;
  const weight=valid?smooth((age-.05)/.145)*(1-smooth((age-.41)/.26))*
    (.78+.07*clamp(count,1,3))*(1-smooth(pace/1.8)):0;
  // Catch the returning blades with the free hand before the delayed
  // crest opens. A short counter-turn follows the release, then relaxes.
  // Both accents are additive and never persist into a new action.
  const gather=smooth((age-.054)/.11)*(1-smooth((age-.19)/.126));
  const open=smooth((age-.225)/.18);
  const release=smooth((age-.252)/.14)*(1-smooth((age-.43)/.19));
  return {weight,open,gather,release};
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
  // During the levitated draw, a lateral casting sweep turns through the
  // hips. Unfold into the existing downward release before the actual hit.
  const sweep=smooth((t-.19)/.19)*(1-smooth((t-.39)/.235));
  return {weight,gather,release,recoil,lift,tuck,sweep,
    lean:(-.30*gather+.36*recoil+.10*sweep)*weight,
    yaw:(-.48*gather+.46*release-.35*sweep)*weight,
    roll:(-.16*gather+.18*recoil+1.20*sweep)*weight,
    bearing:.82-.97*release,elevation:1.13-1.42*release,twist:.24+.99*release};
}

// Seal's cast has two distinct foot silhouettes: a stretched sideways
// flight as the reticle gathers, followed by a narrow upright pointed
// hover at release. The knees collect only as the original lift falls.
// These are presentation-only angular targets; the cast clock, pelvis,
// weapon and hit positions stay on their original trajectories.
export function sealFlightLegCue(elapsed:number,side:number){
  const t=clamp(elapsed,0,1.28),seal=sealCastCue(t);
  const flight=smooth((t-.18)/.125)*(1-smooth((t-.39)/.16));
  const vertical=smooth((t-.46)/.14)*(1-smooth((t-.70)/.16));
  const trailing=side===1;
  const oldThigh=-.22+side*.24-.32*seal.tuck+side*.14*seal.release+(trailing?.62:-.24)*seal.sweep;
  const oldKnee=.37+.72*seal.tuck+(trailing?-.72:.28)*seal.sweep;
  const oldAnkle=-oldKnee*.34+(trailing?.01:.12)*seal.sweep;
  // Do not change the fully inactive pose. The two blends finish before
  // the existing planted-foot recovery to avoid a second landing snap.
  const thigh=mixPose(mixPose(oldThigh,trailing?.12:-.47,flight),trailing?.06:-.14,vertical);
  const knee=mixPose(mixPose(oldKnee,trailing?.10:.56,flight),trailing?.13:.24,vertical);
  const ankle=mixPose(mixPose(oldAnkle,trailing?.15:.04,flight),trailing?.18:.12,vertical);
  const roll=mixPose(mixPose(side*(.06+(trailing?.22:.12)*seal.sweep),side*.085,flight),side*.035,vertical);
  return {thigh,knee,ankle,roll,weight:seal.weight,rollWeight:Math.max(seal.sweep,flight,vertical)*seal.weight,flight,vertical};
}

// Counter: sweep across the target at the real .4305-second contact.
// A short lifted draw and asymmetric landing keep its silhouette distinct
// from the straight charged thrust. All values are presentation only.
export function counterSwordCue(elapsed:number){
  const t=clamp(elapsed,0,1.05);
  const weight=smooth(t/.12)*(1-smooth((t-.72)/.33));
  const wind=smooth(t/.16)*(1-smooth((t-.22)/.23));
  const cross=smooth((t-.19)/.43);
  const float=smooth((t-.13)/.24)*(1-smooth((t-.55)/.34));
  const settle=smooth((t-.58)/.24);
  // Free hand guards the draw, then opens opposite the sword sweep at
  // contact. Keep a distinct short open silhouette before recovery.
  const freeGuard=smooth((t-.045)/.13)*(1-smooth((t-.21)/.15));
  const freeOpen=smooth((t-.25)/.17)*(1-smooth((t-.52)/.25));
  return {weight,wind,cross,float,settle,freeGuard,freeOpen,
    lift:.13*wind+.27*float,
    bearing:1.55-3.04*cross,
    elevation:.59-.51*Math.sin(Math.PI*cross)+.25*settle,
    twist:-.48+1.40*cross,
    roll:(-.24*wind+.19*float)*weight};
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
  // Gather in the air before the advancing sweep, not in a deep squat.
  // The lifted silhouette starts early and resolves into the old landing.
  const gatherFloat=smooth((t-.07)/.16)*(1-smooth((t-.42)/.24));
  const lift=.22*gatherFloat*(1-.65*suspension)+.08*wind+.08*lunge+.28*suspension;
  return {weight,wind,release,follow,lunge,lift,suspension,gatherFloat,
    yaw:(-.76*wind+.37*release+.30*follow)*weight,
    lean:(-.14*wind+.27*lunge-.13*follow)*weight,
    roll:(-.17*wind+.20*lunge)*weight,
    bearing:1.75-1.80*release-.86*follow,
    elevation:.43-.26*release+.12*follow,
    twist:-.48+1.10*release+.27*follow};
}
