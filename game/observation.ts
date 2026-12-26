import { height, observationPosts } from './island';
import { Mesh } from './mesh';

// A small exploration quest: explicit observations after the offer, in any
// order; checkpoint visits never consume crystals or grant coins by proximity.
export type ObservationQuest='offered'|'seeking'|'return'|'complete';
export type ObservationProgress={stage:ObservationQuest;mask:number};
export const LEIA={x:-4,z:30.5,r:2.25,name:'Лея',reward:18} as const;
export const leiaHeight=height(LEIA.x,LEIA.z);
export const OBSERVATION_ALL=3;
export const observationCount=(mask:number)=>Number((mask&1)!==0)+Number((mask&2)!==0);
export const observationCoins=(stage:ObservationQuest,mask:number)=>stage==='complete'&&mask===OBSERVATION_ALL?LEIA.reward:0;
export function validateObservation(raw:unknown):ObservationProgress{
  const value=raw as Partial<ObservationProgress>|null;
  if(!value||typeof value!=='object'||!['offered','seeking','return','complete'].includes(value.stage??''))return {stage:'offered',mask:0};
  if(value.stage==='offered')return {stage:'offered',mask:0};
  const mask=typeof value.mask==='number'&&Number.isInteger(value.mask)&&value.mask>=0&&value.mask<=OBSERVATION_ALL?value.mask:0;
  return {stage:mask===OBSERVATION_ALL?(value.stage==='complete'?'complete':'return'):'seeking',mask};
}
export function leiaNearby(x:number,y:number,z:number){return Number.isFinite(x+y+z)&&Math.hypot(x-LEIA.x,z-LEIA.z)<=LEIA.r&&Math.abs(y-height(x,z))<.5;}
export function observationPostNearby(x:number,y:number,z:number){
  if(!Number.isFinite(x+y+z)||Math.abs(y-height(x,z))>=.5)return -1;
  return observationPosts.findIndex(p=>Math.hypot(x-p.x,z-p.z)<=p.r);
}
export function acceptOrReturnObservation(stage:ObservationQuest,mask:number):ObservationProgress{
  if(stage==='offered')return {stage:'seeking',mask:0};
  if(stage==='return'&&mask===OBSERVATION_ALL)return {stage:'complete',mask};
  return {stage,mask};
}
export function observePost(stage:ObservationQuest,mask:number,index:number):ObservationProgress{
  if(stage!=='seeking'||!Number.isInteger(index)||index<0||index>=observationPosts.length||mask&(1<<index))return {stage,mask};
  const next=mask|(1<<index);return {stage:next===OBSERVATION_ALL?'return':'seeking',mask:next};
}
// A young wind observer wearing a cream hood and russet capelet, carrying
// a brass field instrument. Distinct from Alya's hat and Miro's overalls.
export function leiaMesh(){
  const m=new Mesh(),skin=0xecc39b,teal=0x407a83,dark=0x2d4d62,rust=0xba6d46,gold=0xe8c27d,linen=0xffe6bd,hair=0x63433a,boots=0x735145;
  for(const s of [-1,1]){
    m.tube([s*.14,.12,0],[s*.14,.61,0],.106,.094,dark,10);
    m.ball(s*.14,.10,.075,.126,.10,.19,boots);
    m.tube([s*.23,1.08,0],[s*.35,.70,.08],.105,.085,teal,10,dark);
    m.ball(s*.35,.65,.08,.092,.096,.092,skin);
    m.ball(s*.125,1.44,.285,.044,.061,.022,0x35413d);
    m.ball(s*.120,1.467,.306,.014,.017,.007,0xffffff);
    m.ball(s*.20,1.34,.265,.040,.021,.015,0xe29d88);
    m.ball(s*.27,1.43,-.04,.105,.17,.10,hair);
  }
  m.tube([0,.52,0],[0,1.12,0],.27,.20,teal,16,dark);
  m.tube([0,.57,0],[0,.65,0],.27,.25,gold,16);
  m.ball(0,1.42,0,.295,.31,.295,skin);
  m.ball(0,1.57,-.09,.312,.24,.263,linen,dark,16,9);
  m.ball(0,1.70,-.09,.255,.16,.22,linen,dark,14,8);
  m.ball(0,1.10,-.04,.275,.10,.25,rust);
  m.tube([0,1.08,-.24],[.24,.63,-.25],.13,.09,rust,8);
  m.tube([-.19,1.04,.20],[.16,.65,.25],.026,.026,boots,8);
  m.tube([.20,.73,.23],[.20,.73,.35],.105,.105,gold,12,boots);
  m.tube([.20,.73,.35],[.20,.73,.375],.072,.072,0xa8d7c6,10);
  m.tube([-.055,1.31,.282],[.0,1.30,.292],.009,.009,hair,5);
  m.tube([0,1.30,.292],[.055,1.31,.282],.009,.009,hair,5);
  return m;
}
