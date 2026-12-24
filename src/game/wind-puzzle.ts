import { height, obstacles, platforms, puzzleMechanisms, puzzleMechanismObstacles, puzzleReward, crystalPositions, platformBodyDepth, platformBodyRadius } from './island';
import { wallBlockFraction } from './wall-run';

// Two independent catches; no timed sequence, stamina cost or combat reward.
export const PUZZLE_ALL=3;
export const validatePuzzle=(raw:unknown):number=>typeof raw==='number'&&Number.isInteger(raw)&&raw>=0&&raw<=PUZZLE_ALL?raw:0;
export const puzzleCount=(mask:number)=>Number((mask&1)!==0)+Number((mask&2)!==0);
const rewardIndex=crystalPositions.indexOf(puzzleReward);
export const puzzleRewardIndex=()=>rewardIndex;
export const puzzleRewardBit=()=>rewardIndex>=0?1<<rewardIndex:0;
export const puzzleCrystalUnlocked=(index:number,mask:number)=>index!==puzzleRewardIndex()||mask===PUZZLE_ALL;
export function nearbyPuzzleMechanism(x:number,y:number,z:number){
  if(!Number.isFinite(x+y+z)||Math.abs(y-height(x,z))>.5)return -1;
  let nearest=-1,distance=Infinity;
  puzzleMechanisms.forEach((p,i)=>{const d=Math.hypot(x-p.x,z-p.z);if(d<=p.r&&d<distance){nearest=i;distance=d;}});
  return nearest;
}
// Charged wind only: actual committed impact, lower open front-facing rotor
// blades and verified line of sight. Ordinary hits/counters cannot open it.
export function chargedWindHitsPuzzle(x:number,y:number,z:number,angle:number,index:number){
  const p=puzzleMechanisms[index];if(!p||![x,y,z,angle].every(Number.isFinite)||Math.abs(y-height(x,z))>.55)return false;
  const [tx,py,tz]=p.pivot,ty=py-.65;
  const dx=tx-x,dz=tz-z,range=Math.hypot(dx,dz),sa=Math.sin(angle),ca=Math.cos(angle);
  const forward=dx*sa+dz*ca,side=Math.abs(dx*ca-dz*sa);
  if(z<tz+.18||forward<.45||forward>5.7||side>1.35||forward<range*.86||Math.abs(ty-(y+1.45))>1.55)return false;
  if(wallBlockFraction(x,z,tx,tz,0)<1)return false;
  const steps=Math.ceil(range/.13),fromY=y+1.45;
  for(let i=1;i<steps;i++){
    const t=i/steps,sx=x+dx*t,sz=z+dz*t,sy=fromY+(ty-fromY)*t;
    if(height(sx,sz)+.12>sy)return false;
    if(obstacles.some(o=>o!==puzzleMechanismObstacles[index]&&Math.hypot(sx-o[0],sz-o[1])<o[2]+.025))return false;
    if(platforms.some(o=>Math.hypot(sx-o.x,sz-o.z)<platformBodyRadius(o,sy)+.035&&sy>o.y-platformBodyDepth(o)&&sy<o.y+.12))return false;
  }
  return true;
}
