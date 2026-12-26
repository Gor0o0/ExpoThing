import { height, mainShrine } from './island';
import { Mesh, TAU, type Point } from './mesh';
// Stable IDs from the existing ground-crystal list. Side quest #0 and main
// objective share the actual crystal; no collectable is consumed or duplicated.
export const MAIN_CRYSTALS=[0,1,3] as const;
export const MAIN_MASK=MAIN_CRYSTALS.reduce<number>((mask,i)=>mask|(1<<i),0);
export const MAIN_SHRINE=mainShrine;
export type MainObjective={readonly crystals:number;readonly complete:boolean};
export const mainCrystalCount=(mask:number)=>MAIN_CRYSTALS.filter(i=>(mask&(1<<i))!==0).length;
export const mainReady=(mask:number)=>(mask&MAIN_MASK)===MAIN_MASK;
export function shrineNearby(x:number,y:number,z:number){return Math.hypot(x-MAIN_SHRINE.x,z-MAIN_SHRINE.z)<=MAIN_SHRINE.r&&Math.abs(y-height(x,z))<.5;}
export function validateMain(raw:unknown):MainObjective{
  const value=raw as Partial<MainObjective>|null;
  const n=value?.crystals;
  const crystals=typeof n==='number'&&Number.isInteger(n)&&n>=0&&n<=0x7fffffff?n&MAIN_MASK:0;
  return {crystals,complete:value?.complete===true&&mainReady(crystals)};
}

// A small open compass of light marks the ready/activated shrine in the
// actual arch, without blocking the path or masquerading as a collectible.
export function shrineSigil(complete:boolean){
  const m=new Mesh(),rim=complete?0x9bffe6:0x9edbff,outer=complete?0x3aa98d:0x4385c5;
  for(let i=0;i<32;i++){
    if(i%8===7)continue;
    const a=TAU*i/32,b=TAU*(i+1)/32;
    const p=(angle:number,r:number):Point=>[Math.cos(angle)*r,Math.sin(angle)*r,0];
    m.quad(p(a,.84),p(b,.84),p(b,.79),p(a,.79),rim,outer);
  }
  for(let i=0;i<4;i++){
    const a=TAU*i/4, tip:Point=[Math.cos(a)*1.03,Math.sin(a)*1.03,0];
    const l:Point=[Math.cos(a-.10)*.84,Math.sin(a-.10)*.84,0];
    const r:Point=[Math.cos(a+.10)*.84,Math.sin(a+.10)*.84,0];
    m.tri(l,tip,r,rim,0xffffff,rim);
  }
  return m;
}
