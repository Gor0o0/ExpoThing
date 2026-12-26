import {eastRangeDry,height} from './island';
import {Mesh,TAU,type Point} from './mesh';

// An optional untimed walk around the highland, independent of all main
// objectives. A light is revealed only by local discovery, then explicitly
// lit. Stable bits; never recycle these positions for another reward.
export const EAST_LANTERNS=[
  {x:57.1,z:-24.1,name:'Огонь у развилки'},
  {x:62.7,z:-26,name:'Огонь над склоном'},
  {x:59.9,z:-29.7,name:'Огонь у моря'},
] as const;
export type EastLanternProgress={readonly seen:number;readonly lit:number};
export const EAST_LANTERN_ALL=7,EAST_LANTERN_REWARD=6;
export const EAST_LANTERN_DISCOVERY=3.0,EAST_LANTERN_TOUCH=1.55;
const mask=(raw:unknown)=>typeof raw==='number'&&Number.isInteger(raw)&&raw>=0&&raw<=EAST_LANTERN_ALL?raw:0;
export function validateEastLanterns(raw:unknown):EastLanternProgress{
  const v=raw as Partial<EastLanternProgress>|null,seen=mask(v?.seen);
  return {seen,lit:mask(v?.lit)&seen};
}
export function eastLanternCount(lit:number){return Number(!!(lit&1))+Number(!!(lit&2))+Number(!!(lit&4));}
export const eastLanternCoins=(raw:unknown)=>validateEastLanterns(raw).lit===EAST_LANTERN_ALL?EAST_LANTERN_REWARD:0;
export function eastLanternNearby(x:number,y:number,z:number){
  if(!Number.isFinite(x+y+z)||!eastRangeDry(x,z)||Math.abs(y-height(x,z))>.5)return -1;
  return EAST_LANTERNS.findIndex(p=>Math.hypot(x-p.x,z-p.z)<=EAST_LANTERN_TOUCH);
}
export function discoverEastLanterns(state:EastLanternProgress,x:number,y:number,z:number){
  // Cheap geographic rejection keeps this out of terrain queries elsewhere.
  if(x<54||x>66||z< -33||z> -21||!Number.isFinite(x+y+z)||!eastRangeDry(x,z)||Math.abs(y-height(x,z))>.5)return state;
  let seen=state.seen;
  EAST_LANTERNS.forEach((p,i)=>{if(Math.hypot(x-p.x,z-p.z)<=EAST_LANTERN_DISCOVERY)seen|=1<<i;});
  return seen===state.seen?state:{seen,lit:state.lit};
}
export function lightEastLantern(state:EastLanternProgress,i:number){
  if(!Number.isInteger(i)||i<0||i>=EAST_LANTERNS.length||state.lit&(1<<i))return state;
  return {seen:state.seen|(1<<i),lit:state.lit|(1<<i)};
}
// Low embedded path relief, rather than a tall pass-through obstacle.
// Same geometry in both states: the wind mark changes from muted stone to
// pale gold and a turquoise crystal. Each is one ordinary draw, no post pass.
export function eastLanternMesh(lit:boolean){
  const m=new Mesh(),rim=0x8e9b8a,edge=0x526d6c,face=lit?0xd9d49a:0xa9b8ad,mark=lit?0xffe6a3:0x5d797d,crystal=lit?0x9bfff2:0x719398;
  m.tube([0,-.12,0],[0,.055,0],.49,.46,rim,10,edge);
  m.tube([0,.058,0],[0,.092,0],.40,.38,face,10,edge);
  for(let i=0;i<6;i++){
    const a=TAU*i/6,at=(r:number,t:number):Point=>[Math.sin(a+t)*r,.096,Math.cos(a+t)*r];
    m.tri(at(.31,0),at(.16,-.33),at(.16,.33),mark);
  }
  for(let i=0;i<6;i++){
    const a=TAU*i/6,b=TAU*(i+1)/6,A:Point=[.13*Math.sin(a),.16,.13*Math.cos(a)],B:Point=[.13*Math.sin(b),.16,.13*Math.cos(b)];
    m.tri([0,.095,0],B,A,edge,crystal,crystal);
    m.tri(A,B,[0,.36,0],crystal,lit?0xe0fff0:0xa3b7b0,crystal);
  }
  return m;
}
