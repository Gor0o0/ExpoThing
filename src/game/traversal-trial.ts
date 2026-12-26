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

// A local personal best uses the same simulation clock as the existing
// race. Tenths match the displayed finish time and avoid sub-frame records.
export const validateTrialBest=(raw:unknown,completed:boolean)=>
  completed&&typeof raw==='number'&&Number.isInteger(raw)&&raw>=1&&raw<=Math.round(TRIAL_SECONDS*10)?raw:0;
export const trialResultTenths=(seconds:number)=>
  Number.isFinite(seconds)&&seconds>0&&seconds<=TRIAL_SECONDS?Math.max(1,Math.round(seconds*10)):0;
export function updateTrialBest(previous:number,seconds:number){
  const best=validateTrialBest(previous,true),result=trialResultTenths(seconds);
  return result>0&&(!best||result<best)?{best:result,record:true}:{best,record:false};
}
