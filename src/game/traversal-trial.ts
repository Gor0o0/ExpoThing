import { height, traversalTrial, trialCheckpoints } from './island';

// Authored route only; all gates require actual local terrain-height
// occupancy in their declared order. No combat state or teleport is used.
export type TrialStatus='idle'|'running'|'failed'|'won';
export type TrialFailure='time'|'cancel'|'fall'|'death'|null;
export const validateTrial=(value:unknown)=>value===true;
export const TRIAL_COUNT=trialCheckpoints.length;
export const TRIAL_SECONDS=traversalTrial.duration;
export const TRIAL_REWARD=traversalTrial.reward;
export function trialStartNearby(x:number,y:number,z:number){
  return Number.isFinite(x+y+z)&&Math.hypot(x-traversalTrial.x,z-traversalTrial.z)<=traversalTrial.r&&Math.abs(y-height(x,z))<.5;
}
export function trialGateOccupied(index:number,x:number,y:number,z:number){
  const p=trialCheckpoints[index];
  // The actual ring is ground-level; a jump at knee/waist height can still
  // pass naturally, but a glider high above the course cannot earn a gate.
  return !!p&&Number.isFinite(x+y+z)&&Math.hypot(x-p.x,z-p.z)<=p.r&&y>=height(x,z)-.1&&y-height(x,z)<=1.25;
}
