import { enemySpawns,sentryArena } from './island';

// Follow-up to Leia's observation task: use the same persistent encounter
// identities as the world rewards, without introducing another combat flag
// or forcing a player to repeat achievements they already earned.
export type NorthQuest='offered'|'seeking'|'return'|'complete';
export const NORTH_WATCH={title:'Северный дозор',reward:12} as const;
const SENTRY_ID=enemySpawns.findIndex(([x,z])=>x===sentryArena.x&&z===sentryArena.z);
export const NORTH_SENTRY=1,NORTH_TRIAL=2,NORTH_ALL=NORTH_SENTRY|NORTH_TRIAL;
export const northCount=(mask:number)=>Number((mask&NORTH_SENTRY)!==0)+Number((mask&NORTH_TRIAL)!==0);
type Ledger={spirits:readonly unknown[]};
export function northObjectiveMask(currency:Ledger,combatTrial:boolean){
  return (SENTRY_ID>=0&&currency.spirits[SENTRY_ID]!=null?NORTH_SENTRY:0)|(combatTrial===true?NORTH_TRIAL:0);
}
export function validateNorthQuest(raw:unknown,available:boolean,mask:number):NorthQuest{
  if(!available||raw!=='seeking'&&raw!=='return'&&raw!=='complete')return 'offered';
  return mask===NORTH_ALL?(raw==='complete'?'complete':'return'):'seeking';
}
export function acceptOrReturnNorth(stage:NorthQuest,available:boolean,mask:number):NorthQuest{
  if(!available)return 'offered';
  if(stage==='offered')return mask===NORTH_ALL?'return':'seeking';
  if(stage==='return'&&mask===NORTH_ALL)return 'complete';
  return validateNorthQuest(stage,available,mask);
}
export function northCoins(stage:unknown,available:boolean,mask:number){
  return validateNorthQuest(stage,available,mask)==='complete'?NORTH_WATCH.reward:0;
}
