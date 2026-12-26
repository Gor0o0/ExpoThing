import type {CoopBasicVisual,CoopCastVisual} from './coop';

// Presentation only, derived from already-authoritative room events. No
// RiteState, Game mutation, damage, target selection, or outgoing action.
export type CoopActorCastVisual=CoopCastVisual & {actor?:number};
export type CoopYukiArm={x:number;y:number;z:number;elbow:number};
export type CoopYukiPose={
  kind:string;weight:number;lead:-1|0|1;angle?:number;
  right:CoopYukiArm;left:CoopYukiArm;
  staffBearing:number;staffElevation:number;staffTwist:number;
};
const clamp01=(n:number)=>Math.max(0,Math.min(1,Number.isFinite(n)?n:0));
const mix=(a:number,b:number,w:number)=>a+(b-a)*w;
const smooth=(x:number)=>x*x*(3-2*x);
const idle=():CoopYukiPose=>({
  kind:'idle',weight:0,lead:0,
  right:{x:-.18,y:.10,z:.26,elbow:-.24},left:{x:-.12,y:-.09,z:-.22,elbow:-.18},
  staffBearing:.68,staffElevation:1.18,staffTwist:.15,
});
type Action=Pick<CoopCastVisual,'phase'|'progress'|'angle'>&{kind:string;lead:-1|0|1};
export function coopYukiPose(actor:0|1,basics?:readonly CoopBasicVisual[],casts?:readonly CoopActorCastVisual[]):CoopYukiPose{
  const actorCasts=casts?.filter(c=>c.hero===1&&c.actor===actor)??[];
  const ownBasic=basics?.filter(b=>b.hero===1&&b.actor===actor)??[];
  // A new windup wins over fading previous actions. Prayer/Domain give a
  // sustained stance, but a fresh authoritative choice gets its own beat.
  const realCast=actorCasts.find(c=>c.phase==='charge'&&c.kind!=='prayer'&&c.kind!=='domain');
  const currentBasic=ownBasic.find(b=>b.phase==='charge');
  const newestImpact=<T extends {phase:string;progress:number}>(items:readonly T[])=>items.reduce<T|undefined>((best,v)=>v.phase==='impact'&&(!best||v.progress<=best.progress)?v:best,undefined);
  const choice=newestImpact(actorCasts.filter(c=>['ripple','purity','chaos','oath'].includes(c.kind)&&c.progress<.85));
  const ambient=actorCasts.find(c=>c.phase==='charge'&&(c.kind==='prayer'||c.kind==='domain'));
  const cast=realCast??choice??ambient??newestImpact(actorCasts);
  const basic=currentBasic??(!cast?newestImpact(ownBasic):undefined);
  let action:Action|undefined;
  if(basic){action={kind:'basic'+basic.step,phase:basic.phase,progress:basic.progress,angle:basic.angle,lead:basic.step===1?1:basic.step===2?-1:0};}
  else if(cast){
    action={kind:cast.kind,phase:cast.phase,progress:cast.progress,angle:cast.angle,lead:cast.kind==='ray'?1:cast.kind==='feather'?-1:0};
  }
  if(!action)return idle();
  const p=clamp01(action.progress);
  const weight=action.phase==='impact'?1-smooth(p):action.kind==='prayer'||action.kind==='domain'?.42+.28*Math.sin(Math.PI*p):smooth(p);
  const wide=action.kind==='field'||action.kind==='domain'||action.kind==='oath'||action.kind==='chaos'||action.kind==='basic3';
  const lifted=action.kind==='prayer'||action.kind==='purity'||action.kind==='domain'||action.kind==='oath'||action.kind==='field';
  const rightLead=action.lead===1||action.lead===0,leftLead=action.lead===-1||action.lead===0;
  return {
    kind:action.kind,weight,lead:action.lead,angle:Number.isFinite(action.angle)?action.angle:undefined,
    right:{x:rightLead?(lifted?-1.40:-1.17):-.54,y:wide?.34:.24,z:wide?.94:.54,elbow:rightLead?-.26:-.58},
    left:{x:leftLead?(lifted?-.96:-1.12):-.38,y:wide?-.36:-.18,z:wide?-1.14:-.55,elbow:leftLead?-.39:-.67},
    staffBearing:mix(.68,wide?.42:action.lead===-1?.58:.18,weight),
    staffElevation:mix(1.18,lifted?1.43:wide?.90:.68,weight),
    staffTwist:mix(.15,wide?.34:.24,weight),
  };
}
export function coopYukiWisps(t:number,pose:CoopYukiPose){
  t=Number.isFinite(t)?t:0;
  const w=clamp01(pose.weight);
  return ([-1,1] as const).map(side=>{
    const theta=t*1.3+side*Math.PI*.5,lead=pose.lead===side||pose.lead===0?w:0;
    return {
      x:side*(.72+.11*Math.sin(theta)+.19*w),
      y:1.57+.14*Math.cos(theta)+.14*w+.15*lead,
      z:-.18+.22*Math.sin(theta)+.38*w+.25*lead,
      yaw:side*.55+.22*Math.sin(theta),roll:side*(.30+.24*w),
      size:.27+w*.06,power:.17+w*.23,
    };
  });
}
