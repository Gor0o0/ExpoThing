import { height, combatTrialSite } from './island';

// The start and both authored waves occupy ordinary dry ground, separated
// from the northern sentry's 7.5-unit detection circle.
export const COMBAT_TRIAL={...combatTrialSite,reward:8};
export const COMBAT_TRIAL_WAVES:readonly (readonly (readonly [number,number])[])[]=[
  [[12,-34.4]],[[10,-34],[14,-34]],
];
export type CombatTrialStatus='idle'|'running'|'won'|'failed';
export type CombatTrialFailure='cancel'|'left'|'fall'|'death'|null;
export const validateCombatTrial=(v:unknown)=>v===true;
export const combatTrialStartNearby=(x:number,y:number,z:number)=>Number.isFinite(x+y+z)&&
  Math.hypot(x-COMBAT_TRIAL.startX,z-COMBAT_TRIAL.startZ)<=COMBAT_TRIAL.startRadius&&Math.abs(y-height(x,z))<.5;
export const insideCombatTrial=(x:number,z:number)=>Math.hypot(x-COMBAT_TRIAL.x,z-COMBAT_TRIAL.z)<=COMBAT_TRIAL.r;
export function limitCombatTrial(x:number,z:number):[number,number]{
  const dx=x-COMBAT_TRIAL.x,dz=z-COMBAT_TRIAL.z,d=Math.hypot(dx,dz),r=COMBAT_TRIAL.r-.35;
  return d>r?[COMBAT_TRIAL.x+dx/d*r,COMBAT_TRIAL.z+dz/d*r]:[x,z];
}
