import {height} from './island';
import {Mesh,TAU} from './mesh';

// Both vanes face north initially. Turn each toward its partner to open
// the small island's cache. The state is two packed base-four headings;
// the solved value is permanent and pays exactly once.
export const ISLET_VANES=[{x:-2,z:61.8,target:1},{x:2,z:61.8,target:3}] as const;
export const ISLET_VANES_SOLVED=13,ISLET_VANES_REWARD=5;
export const validateVanes=(v:unknown,unlocked:boolean)=>unlocked&&typeof v==='number'&&Number.isInteger(v)&&v>=0&&v<16?v:0;
export const vaneHeading=(v:number,i:number)=>i===0?v%4:Math.floor(v/4);
export const vaneAligned=(v:number,i:number)=>vaneHeading(v,i)===ISLET_VANES[i]?.target;
export const vaneAngle=(v:number,i:number)=>vaneHeading(v,i)*Math.PI/2;
export const vaneName=(v:number,i:number)=>['север','восток','юг','запад'][vaneHeading(v,i)];
export function rotateVane(v:number,i:number){
  if(v===ISLET_VANES_SOLVED||i<0||i>1||!Number.isInteger(i))return v;
  const h=vaneHeading(v,i);
  return v+(((h+1)%4)-h)*(i===0?1:4);
}
export function nearbyVane(x:number,y:number,z:number){
  if(!Number.isFinite(x+y+z)||Math.abs(y-height(x,z))>.5)return -1;
  return ISLET_VANES.findIndex(p=>Math.hypot(x-p.x,z-p.z)<=1.58);
}
// Two tiny reusable meshes, no dynamic tessellation or extra post pass.
export function vaneStandMesh(){
  const m=new Mesh();
  m.tube([0,.03,0],[0,.16,0],.49,.42,0x897f69,12,0x625e54);
  m.tube([0,.16,0],[0,.36,0],.29,.21,0xc1b49a,12,0x80766b);
  m.tube([0,.22,0],[0,1.10,0],.085,.065,0x627f82,8,0x344e59);
  for(let i=0;i<4;i++){const a=i*TAU/4,b=a+.10;
    m.tri([Math.sin(a)*.37,.174,-Math.cos(a)*.37],[Math.sin(b)*.27,.174,-Math.cos(b)*.27],[Math.sin(a-.10)*.27,.174,-Math.cos(a-.10)*.27],i===0?0xffe6a4:0xd9e8d5);
  }
  return m;
}
export function vaneArrowMesh(aligned:boolean){
  const m=new Mesh(),color=aligned?0x75dfaa:0xe9bc65,side=aligned?0x287a68:0x9d6943;
  // Arrow points north (-Z), clockwise via negative model yaw.
  m.tube([0,0,0],[0,.07,0],.15,.12,side,10,color);
  for(const y of [.04,.10]){
    m.quad([-.10,y,.51],[.10,y,.51],[.10,y,-.28],[-.10,y,-.28],color,color);
    m.tri([-.29,y,-.23],[.29,y,-.23],[0,y,-.65],color,color,color);
  }
  m.quad([-.10,.04,.51],[-.10,.10,.51],[-.10,.10,-.28],[-.10,.04,-.28],side,side);
  m.quad([.10,.04,.51],[.10,.10,.51],[.10,.10,-.28],[.10,.04,-.28],side,side);
  m.quad([-.29,.04,-.23],[-.29,.10,-.23],[0,.10,-.65],[0,.04,-.65],side,side);
  m.quad([.29,.04,-.23],[.29,.10,-.23],[0,.10,-.65],[0,.04,-.65],side,side);
  return m;
}
