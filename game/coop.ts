import type {HeroId} from './party';
import {JUMP_MS,RESCUE_MS,COOP_PING_MS,COOP_MEET_MS,COOP_MEET_DONE_MS,COOP_MEET_REACH,roomMapInvitePoint,validCoopSignal,type CoopSignal,trainingAbility,type TrainingCastKind} from './coopRoom';
export type CoopPose={x:number;y:number;z:number;face:number;pace:number;hp:number;menu:boolean;blocked:boolean};
export type CoopInputPose=Omit<CoopPose,'hp'>&{motionAck?:number;jumpAck?:number};
export type CoopChargeMotion={serial:number;angle:number;elapsedMs:number;done:boolean};
export type CoopJump=CoopChargeMotion&{boosted?:true};
export type CoopPeer=CoopPose&{id:0|1;hero:HeroId;connected:boolean;combat:boolean;abilityCooldown:number;altAbilityCooldown:number;fieldCooldown:number;prayerGauge:number;domainCharge:number;prayer:CoopPrayer|null;motion:CoopChargeMotion|null;jump:CoopJump|null;casting:boolean;striking:boolean;basicStep:number;basicCooldown:number};
export type CoopWind={pads:[0|1|null,0|1|null];openMs:number;used?:[boolean,boolean]};
type RotorState={actor:0|1;ageMs:number}|null;
export type CoopRotors=[RotorState,RotorState];
export type CoopPing={actor:0|1;x:number;y:number;z:number;remainingMs:number};
export type CoopMapOffer={marker:string;serial:number};
export type CoopMapOffers=[CoopMapOffer|null,CoopMapOffer|null];
export type CoopRendezvous=CoopPing&{serial:number;marker:string;ready:[boolean,boolean];complete:boolean};
export type CoopPractice={active:boolean;ready:[boolean,boolean]};
export type CoopRetry={ready:[boolean,boolean]};
export type CoopRescue={actor:0|1;target:0|1;remainingMs:number};
export type CoopLookout={visited:boolean;ready:[boolean,boolean]};
export type CoopSurvey={unlocked:boolean;stage:0|1|2;ready:[boolean,boolean]};
export type CoopEnemy={id:0;x:number;y:number;z:number;maxHp:6;hp:number;face:number;windup:number;cooldown:number;stun:number;target:0|1|null};
export type CoopBasic={serial:number;actor:0|1;hero:HeroId;step:number;length:number;origin:{x:number;y:number;z:number};center:{x:number;y:number;z:number};angle:number;windupMs:number;remainingMs:number};
export type CoopBasicStarted=CoopBasic&{type:'basicStarted'};
export type CoopStrike=Omit<CoopBasic,'windupMs'|'remainingMs'>&{type:'strike';target:0;outcome:'hit'|'miss'|'cancelled';hit:boolean;enemyHp:number;damage:number};
export type CoopBasicVisual=Pick<CoopBasic,'serial'|'actor'|'hero'|'step'|'origin'|'center'|'angle'>&{phase:'charge'|'impact';progress:number;hit?:boolean};
export type CoopCastKind=TrainingCastKind;
export type CoopCastPoint={x:number;y:number;z:number};
export type CoopCast={serial:number;actor:0|1;hero:HeroId;kind:CoopCastKind;origin:CoopCastPoint;center:CoopCastPoint;impactOrigin?:CoopCastPoint;angle:number;windupMs:number;remainingMs:number};
export type CoopCastStarted=CoopCast&{type:'castStarted'};
export type CoopCastResolved=Omit<CoopCast,'windupMs'|'remainingMs'>&{type:'castResolved';outcome:'hit'|'miss'|'cancelled';enemyHp:number;damage:number};
export type CoopPrayer={mode:'prayer'|'domain';serial:number;origin:CoopCastPoint;center:CoopCastPoint;angle:number;picks:(0|1|2)[];remainingMs:number;readyMs:number};
export type CoopPrayerEffect=Pick<CoopPrayer,'mode'|'serial'|'origin'|'center'|'angle'>&{type:'prayerEffect';actor:0|1;kind:'ripple'|'purity'|'chaos'|'oath'|'cancelled';pick:number;damage:number;enemyHp:number};
export type CoopCastVisual=Omit<Pick<CoopCast,'serial'|'hero'|'kind'|'origin'|'center'|'angle'|'impactOrigin'>,'kind'>&{kind:CoopCastKind|'prayer'|'ripple'|'purity'|'chaos'|'domain'|'oath';pick?:number}&{phase:'charge'|'impact';progress:number;hit?:boolean};
export type CoopEnemyStrike={type:'enemyStrike';serial:number;origin:{x:number;y:number;z:number};victims:{id:0|1;hp:number}[]};
export type CoopMessage=
  | {type:'welcome';id:0|1;token:string;hero:HeroId;pose:CoopPose}
  | {type:'state';revision:number;players:CoopPeer[];enemy:CoopEnemy;wind:CoopWind;survey?:CoopSurvey;lookout?:CoopLookout;lookoutSouth?:CoopLookout;rescue?:CoopRescue|null;retry?:CoopRetry|null;practice?:CoopPractice|null;pings?:CoopPing[];rotors?:CoopRotors;mapInvites?:true;mapInviteDismiss?:true;mapOffers?:CoopMapOffers;rendezvous?:CoopRendezvous;casts:CoopCast[];basics:CoopBasic[]}
  | CoopStrike
  | CoopBasicStarted
  | CoopEnemyStrike
  | CoopCastStarted
  | CoopCastResolved
  | CoopPrayerEffect
  | {type:'partnerSignal';actor:0|1;signal:CoopSignal}
  | {type:'returnedToVillage';actor:0|1}
  | {type:'retreated';actors:(0|1)[]}
  | {type:'rested';actor:0|1;site:0|1;hp:5}
  | {type:'selected';hero:HeroId}
  | {type:'error';reason:string};
export const privateEndpoint=(input:string)=>{
  const raw=input.trim();
  const match=raw.match(/^(?:ws:\/\/)?(127\.0\.0\.1|localhost|10(?:\.\d{1,3}){3}|192\.168(?:\.\d{1,3}){2}|172\.(?:1[6-9]|2\d|3[01])(?:\.\d{1,3}){2}):(\d{1,5})$/);
  if(!match||+match[2]<1||+match[2]>65535)return null;
  if(match[1]!=='localhost'&&match[1].split('.').some(v=>+v>255))return null;
  return 'ws://'+match[1]+':'+match[2];
};
const finite=(v:unknown,min:number,max:number):v is number=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
const hero=(v:unknown):v is HeroId=>v===0||v===1;
const pose=(v:unknown):v is CoopPose=>{
  if(!v||typeof v!=='object')return false;
  const p=v as CoopPose;
  return finite(p.x,-100,100)&&finite(p.y,-10,100)&&finite(p.z,-100,100)&&finite(p.face,-100,100)&&finite(p.pace,0,24)&&finite(p.hp,0,5)&&Number.isInteger(p.hp)&&typeof p.menu==='boolean'&&typeof p.blocked==='boolean';
};
const point=(p:unknown):p is {x:number;y:number;z:number}=>!!p&&typeof p==='object'&&'x'in p&&'y'in p&&'z'in p&&finite(p.x,-100,100)&&finite(p.y,-10,100)&&finite(p.z,-100,100);
const enemyHp=(n:unknown):n is number=>finite(n,0,6)&&Number.isInteger(n);
const enemy=(p:unknown):p is CoopEnemy=>point(p)&&'id'in p&&p.id===0&&'maxHp'in p&&p.maxHp===6&&'hp'in p&&enemyHp(p.hp)&&'face'in p&&finite(p.face,-Math.PI,Math.PI)&&'windup'in p&&finite(p.windup,0,.59)&&'cooldown'in p&&finite(p.cooldown,0,1.36)&&'stun'in p&&finite(p.stun,0,2)&&'target'in p&&(p.target===null||hero(p.target));
const wind=(m:unknown):m is CoopWind=>{if(!m||typeof m!=='object')return false;const w=m as CoopWind;
  return Array.isArray(w.pads)&&w.pads.length===2&&w.pads.every(p=>p===null||hero(p))&&(w.pads[0]===null||w.pads[0]!==w.pads[1])&&finite(w.openMs,0,12000)&&(w.openMs===0||w.pads.every(hero))&&(w.used===undefined||w.openMs>0&&Array.isArray(w.used)&&w.used.length===2&&w.used.every(v=>typeof v==='boolean'));};
const rotors=(v:unknown):v is CoopRotors=>Array.isArray(v)&&v.length===2&&
  v.every(r=>r===null||typeof r==='object'&&Object.keys(r).every(k=>k==='actor'||k==='ageMs')&&
    hero(r.actor)&&Number.isSafeInteger(r.ageMs)&&r.ageMs>=0);
const pings=(v:unknown,players:CoopPeer[]):v is CoopPing[]=>{
 if(!Array.isArray(v)||v.length>2||new Set(v.map(p=>p?.actor)).size!==v.length)return false;
 return v.every(q=>{const p=q as CoopPing;return !!p&&Object.keys(p).every(k=>['actor','x','y','z','remainingMs'].includes(k))&&hero(p.actor)&&point(p)&&Number.isInteger(p.remainingMs)&&finite(p.remainingMs,1,COOP_PING_MS)&&players.some(q=>q.id===p.actor&&q.connected&&q.hp>0);})&&(v.length===0||players.filter(p=>p.connected).length===2);
};
const invitePoint=(marker:unknown,s:CoopSurvey|undefined,l:CoopLookout|undefined)=>roomMapInvitePoint(marker,!!s?.unlocked,s?.stage??0,!!l?.visited);
const matchingInvitePoint=(p:{x:number;y:number;z:number},q:{x:number;y:number;z:number})=>p.x===q.x&&p.y===q.y&&p.z===q.z;
const mapOffers=(v:unknown,players:CoopPeer[],current:CoopPing[],s:CoopSurvey|undefined,l:CoopLookout|undefined):v is CoopMapOffers=>{
 if(!Array.isArray(v)||v.length!==2)return false;
 return v.every((o,i)=>{
   if(o===null)return true;
   if(!o||typeof o!=='object'||!Object.keys(o).every(k=>k==='marker'||k==='serial')||!Number.isSafeInteger(o.serial)||o.serial<=0||typeof o.marker!=='string')return false;
   const target=invitePoint(o.marker,s,l),ping=current.find(p=>p.actor===i);
   return !!target&&!!ping&&matchingInvitePoint(ping,target)&&players.length===2&&players.every(p=>p.connected&&p.hp>0);
 })&&(!v[0]||!v[1]||v[0].serial!==v[1].serial);
};
const rendezvous=(v:unknown,players:CoopPeer[],s:CoopSurvey|undefined,l:CoopLookout|undefined):v is CoopRendezvous=>{
 if(!v||typeof v!=='object')return false;
 const m=v as CoopRendezvous,target=invitePoint(m.marker,s,l);
 return Object.keys(m).every(k=>['serial','actor','marker','x','y','z','remainingMs','ready','complete'].includes(k))&&hero(m.actor)&&
   Number.isSafeInteger(m.serial)&&m.serial>0&&typeof m.marker==='string'&&!!target&&matchingInvitePoint(m,target)&&
   typeof m.complete==='boolean'&&Number.isSafeInteger(m.remainingMs)&&finite(m.remainingMs,1,m.complete?COOP_MEET_DONE_MS:COOP_MEET_MS)&&
   Array.isArray(m.ready)&&m.ready.length===2&&m.ready.every(v=>typeof v==='boolean')&&m.complete===m.ready.every(Boolean)&&players.length===2&&players.every(p=>p.connected&&p.hp>0)&&
   (m.complete||m.ready.every((ready,i)=>!ready||players.some(p=>p.id===i&&!p.menu&&!p.blocked&&!p.combat&&!p.casting&&!p.striking&&!p.jump&&!p.motion&&!p.prayer&&p.pace<.8&&Math.hypot(p.x-m.x,p.z-m.z)<=COOP_MEET_REACH&&Math.abs(p.y-m.y)<=.55)));
};
const practice=(v:unknown,players:CoopPeer[],foe:CoopEnemy):v is CoopPractice=>{
 if(!v||typeof v!=='object')return false;const p=v as CoopPractice;
 return Object.keys(p).every(k=>['active','ready'].includes(k))&&typeof p.active==='boolean'&&Array.isArray(p.ready)&&p.ready.length===2&&p.ready.every(v=>typeof v==='boolean')&&!p.ready.every(Boolean)&&(p.active?foe.hp>0&&players.length===2&&players.every(q=>q.connected)&&players.some(q=>q.hp>0)&&!p.ready.some(Boolean):foe.hp===0&&p.ready.every((v,i)=>!v||players.length===2&&players.every(q=>q.connected&&q.hp>0)&&players.some(q=>q.id===i)));
};
const retry=(v:unknown,players:CoopPeer[]):v is CoopRetry=>{
 if(!v||typeof v!=='object')return false;const r=v as CoopRetry;
 return Object.keys(r).every(k=>k==='ready')&&Array.isArray(r.ready)&&r.ready.length===2&&r.ready.every(v=>typeof v==='boolean')&&players.length>0&&players.every(p=>p.connected&&p.hp===0)&&r.ready.every((v,i)=>!v||players.some(p=>p.id===i))&&!players.every(p=>r.ready[p.id]);
};
const rescue=(r:unknown,players:CoopPeer[]):r is CoopRescue=>{
 if(!r||typeof r!=='object')return false;
 const a=r as CoopRescue;
 return Object.keys(a).every(k=>['actor','target','remainingMs'].includes(k))&&hero(a.actor)&&hero(a.target)&&a.actor!==a.target&&Number.isInteger(a.remainingMs)&&finite(a.remainingMs,1,RESCUE_MS)&&players.some(p=>p.id===a.actor&&p.connected&&p.hp>0)&&players.some(p=>p.id===a.target&&p.connected&&p.hp===0);
};
const survey=(m:unknown):m is CoopSurvey=>{
  if(!m||typeof m!=='object')return false;
  const s=m as CoopSurvey;
  return typeof s.unlocked==='boolean'&&(s.stage===0||s.stage===1||s.stage===2)&&Array.isArray(s.ready)&&s.ready.length===2&&s.ready.every(v=>typeof v==='boolean')&&(s.unlocked||s.stage===0&&!s.ready.some(Boolean))&&(s.stage!==2||!s.ready.some(Boolean))&&!s.ready.every(Boolean);
};
const lookout=(m:unknown,players:CoopPeer[],s:CoopSurvey|undefined):m is CoopLookout=>{
 if(!m||typeof m!=='object'||!s?.unlocked||s.stage!==2)return false;
 const p=m as CoopLookout;
 return Object.keys(p).every(k=>k==='visited'||k==='ready')&&typeof p.visited==='boolean'&&Array.isArray(p.ready)&&p.ready.length===2&&p.ready.every(v=>typeof v==='boolean')&&!p.ready.every(Boolean)&&(!p.visited||!p.ready.some(Boolean))&&p.ready.every((v,i)=>!v||players.length===2&&players.every(q=>q.connected&&q.hp>0)&&players.some(q=>q.id===i));
};
const basicBase=(m:unknown):boolean=>{
  if(!m||typeof m!=='object')return false;
  const c=m as CoopBasic;
  return Number.isSafeInteger(c.serial)&&c.serial>0&&hero(c.actor)&&hero(c.hero)&&c.length===(c.hero===0?4:3)&&Number.isInteger(c.step)&&finite(c.step,1,c.length)&&point(c.origin)&&point(c.center)&&finite(c.angle,-Math.PI,Math.PI);
};
const basic=(m:unknown):m is CoopBasic=>{if(!basicBase(m))return false;const b=m as CoopBasic;
  return b.windupMs===([ [297,347,566,555],[180,230,340] ][b.hero][b.step-1])&&finite(b.remainingMs,0,b.windupMs);
};
const chargeMotion=(m:unknown):m is CoopChargeMotion|null=>{
  if(m===null)return true;
  if(!m||typeof m!=='object')return false;
  const motion=m as CoopChargeMotion;
  return Number.isSafeInteger(motion.serial)&&motion.serial>0&&finite(motion.angle,-Math.PI,Math.PI)&&finite(motion.elapsedMs,0,1050)&&typeof motion.done==='boolean'&&(motion.elapsedMs<1050||motion.done);
};
const jumpMotion=(m:unknown):m is CoopJump|null=>{
  if(m===null)return true;
  if(!m||typeof m!=='object')return false;
  const j=m as CoopJump;
  return Number.isSafeInteger(j.serial)&&j.serial>0&&finite(j.angle,-Math.PI,Math.PI)&&finite(j.elapsedMs,0,JUMP_MS)&&typeof j.done==='boolean'&&(j.elapsedMs<JUMP_MS||j.done)&&(j.boosted===undefined||j.boosted===true);
};
const prayer=(m:unknown):m is CoopPrayer=>{
  if(!m||typeof m!=='object')return false;
  const p=m as CoopPrayer;
  return (p.mode==='prayer'||p.mode==='domain')&&Number.isSafeInteger(p.serial)&&p.serial>0&&point(p.origin)&&point(p.center)&&finite(p.angle,-Math.PI,Math.PI)&&Array.isArray(p.picks)&&p.picks.length<=(p.mode==='domain'?3:2)&&p.picks.every(v=>Number.isInteger(v)&&finite(v,0,2))&&finite(p.remainingMs,0,p.mode==='domain'?8000:5000)&&finite(p.readyMs,0,300);
};
const castBase=(m:unknown):boolean=>{
  if(!m||typeof m!=='object')return false;
  const c=m as CoopCast;return Number.isSafeInteger(c.serial)&&c.serial>0&&hero(c.actor)&&hero(c.hero)&&(c.hero===0?(c.kind==='seal'||c.kind==='charged'):(c.kind==='ray'||c.kind==='feather'||c.kind==='field'))&&point(c.origin)&&point(c.center)&&finite(c.angle,-Math.PI,Math.PI)&&(c.kind==='charged'?point(c.impactOrigin)&&Math.hypot(c.impactOrigin.x-c.origin.x,c.impactOrigin.z-c.origin.z)<=2.21&&Math.abs(c.impactOrigin.y-c.origin.y)<=1.2:c.impactOrigin===undefined);
};
const cast=(m:unknown):m is CoopCast=>{if(!castBase(m))return false;const c=m as CoopCast;return c.windupMs===trainingAbility(c.hero,c.kind).windupMs&&finite(c.remainingMs,0,c.windupMs);};
export function parseCoopMessage(raw:string):CoopMessage|null{
  try {
    const m=JSON.parse(raw);
    if(!m||typeof m!=='object')return null;
    if(m.type==='welcome'&&hero(m.id)&&hero(m.hero)&&typeof m.token==='string'&&/^[a-f0-9]{48}$/.test(m.token)&&pose(m.pose))return m;
    if(m.type==='state'&&Number.isSafeInteger(m.revision)&&Array.isArray(m.players)&&m.players.length<=2&&new Set(m.players.map((p:CoopPeer)=>p.id)).size===m.players.length&&m.players.every((p:CoopPeer)=>pose(p)&&hero(p.id)&&hero(p.hero)&&typeof p.connected==='boolean'&&typeof p.combat==='boolean'&&finite(p.abilityCooldown,0,5000)&&finite(p.altAbilityCooldown,0,3000)&&finite(p.fieldCooldown,0,p.hero===1?3600:0)&&Number.isInteger(p.prayerGauge)&&finite(p.prayerGauge,0,p.hero===1?4:0)&&Number.isInteger(p.domainCharge)&&finite(p.domainCharge,0,p.hero===1?3:0)&&(p.prayer===null||p.hero===1&&p.prayerGauge===0&&prayer(p.prayer)&&(p.prayer.mode==='prayer'||p.domainCharge===0))&&chargeMotion(p.motion)&&(p.motion===null||p.hero===0)&&jumpMotion(p.jump)&&(p.jump===null||p.motion===null&&p.blocked===!p.jump.done)&&typeof p.casting==='boolean'&&typeof p.striking==='boolean'&&Number.isInteger(p.basicStep)&&finite(p.basicStep,0,p.hero===0?4:3)&&finite(p.basicCooldown,0,1200))&&(m.retry===undefined||m.retry===null||retry(m.retry,m.players))&&(m.rescue===undefined||m.rescue===null||rescue(m.rescue,m.players))&&(m.pings===undefined||pings(m.pings,m.players)&&(!m.pings.length||m.enemy?.hp===0))&&enemy(m.enemy)&&(m.rotors===undefined||m.enemy.hp===0&&!m.practice?.active&&rotors(m.rotors))&&(m.mapInviteDismiss===undefined||m.mapInviteDismiss===true)&&(m.mapInvites===undefined||m.mapInvites===true&&m.enemy.hp===0&&!m.practice?.active)&&(m.practice===undefined||m.practice===null||practice(m.practice,m.players,m.enemy))&&wind(m.wind)&&(m.survey===undefined||survey(m.survey)&&(!m.survey.unlocked||m.enemy.hp===0))&&(m.lookout===undefined||m.enemy.hp===0&&lookout(m.lookout,m.players,m.survey))&&(m.lookoutSouth===undefined||m.enemy.hp===0&&!m.practice?.active&&m.lookout?.visited===true&&lookout(m.lookoutSouth,m.players,m.survey))&&(m.mapOffers===undefined||m.mapInvites===true&&mapOffers(m.mapOffers,m.players,m.pings??[],m.survey,m.lookout))&&(m.rendezvous===undefined||m.mapInvites===true&&m.mapOffers!==undefined&&rendezvous(m.rendezvous,m.players,m.survey,m.lookout))&&Array.isArray(m.casts)&&m.casts.length<=2&&new Set(m.casts.map((c:CoopCast)=>c.actor)).size===m.casts.length&&m.casts.every(cast)&&Array.isArray(m.basics)&&m.basics.length<=2&&new Set(m.basics.map((b:CoopBasic)=>b.actor)).size===m.basics.length&&m.basics.every(basic))return m;
    if(m.type==='basicStarted'&&basic(m))return m as CoopBasicStarted;
    if(m.type==='strike'&&basicBase(m)&&m.target===0&&['hit','miss','cancelled'].includes(m.outcome)&&m.hit===(m.outcome==='hit')&&enemyHp(m.enemyHp)&&Number.isInteger(m.damage)&&finite(m.damage,0,m.step>=3?2:1)&&(m.hit?m.damage>0:m.damage===0))return m;
    if(m.type==='castStarted'&&cast(m))return m as CoopCastStarted;
    if(m.type==='castResolved'&&castBase(m)&&['hit','miss','cancelled'].includes(m.outcome)&&enemyHp(m.enemyHp)&&Number.isInteger(m.damage)&&finite(m.damage,0,2)&&(m.outcome==='hit'?m.damage>0:m.damage===0))return m;
    if(m.type==='prayerEffect'&&Number.isSafeInteger(m.serial)&&m.serial>0&&hero(m.actor)&&point(m.origin)&&point(m.center)&&finite(m.angle,-Math.PI,Math.PI)&&((m.mode==='prayer'&&['ripple','purity','chaos','cancelled'].includes(m.kind))||(m.mode==='domain'&&['ripple','oath','cancelled'].includes(m.kind)))&&Number.isInteger(m.pick)&&finite(m.pick,m.kind==='ripple'?1:0,m.mode==='domain'?3:2)&&(m.kind!=='purity'||m.pick===2)&&enemyHp(m.enemyHp)&&Number.isInteger(m.damage)&&finite(m.damage,0,m.kind==='cancelled'?0:m.kind==='ripple'?1:m.kind==='oath'?3+m.pick:2))return m as CoopPrayerEffect;
    if(m.type==='enemyStrike'&&Number.isSafeInteger(m.serial)&&m.serial>0&&point(m.origin)&&Array.isArray(m.victims)&&m.victims.length<=2&&new Set(m.victims.map((v:{id:number})=>v.id)).size===m.victims.length&&m.victims.every((v:{id:unknown;hp:unknown})=>v&&hero(v.id)&&finite(v.hp,0,5)&&Number.isInteger(v.hp)))return m;
    if(m.type==='partnerSignal'&&Object.keys(m).every(k=>['type','actor','signal'].includes(k))&&hero(m.actor)&&validCoopSignal(m.signal))return m;
    if(m.type==='returnedToVillage'&&Object.keys(m).every(k=>['type','actor'].includes(k))&&hero(m.actor))return m;
    if(m.type==='retreated'&&Object.keys(m).every(k=>['type','actors'].includes(k))&&Array.isArray(m.actors)&&m.actors.length>=1&&m.actors.length<=2&&m.actors.every(hero)&&new Set(m.actors).size===m.actors.length)return m;
    if(m.type==='rested'&&Object.keys(m).every(k=>['type','actor','site','hp'].includes(k))&&hero(m.actor)&&hero(m.site)&&m.hp===5)return m;
    if(m.type==='selected'&&hero(m.hero))return m;
    if(m.type==='error'&&typeof m.reason==='string'&&m.reason.length<100)return m;
  }catch{/* malformed input */}
  return null;
}
export function approachPeer(current:CoopPeer|null,target:CoopPeer|null,dt:number):CoopPeer|null{
  if(!target?.connected)return null;
  if(!current||current.id!==target.id||Math.hypot(current.x-target.x,current.y-target.y,current.z-target.z)>8)return {...target};
  const a=1-Math.exp(-Math.max(0,Math.min(.1,dt))*15);
  return {...target,x:current.x+(target.x-current.x)*a,y:current.y+(target.y-current.y)*a,z:current.z+(target.z-current.z)*a,face:current.face+Math.atan2(Math.sin(target.face-current.face),Math.cos(target.face-current.face))*a};
}
