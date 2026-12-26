// Two existing characters share the same progression, stamina and combat state.
// The save is an independent preference: it cannot erase the world ledger.
export type HeroId=0|1;
export type Formation={members:readonly HeroId[];active:HeroId};
export const defaultFormation=():Formation=>({members:[0,1],active:0});
export const isHero=(value:unknown):value is HeroId=>value===0||value===1;
export function validateFormation(raw:unknown):Formation{
  if(!raw||typeof raw!=='object')return defaultFormation();
  const v=raw as Partial<Formation>;
  if(!Array.isArray(v.members)||v.members.length<1||v.members.length>2||!v.members.every(isHero)||new Set(v.members).size!==v.members.length)return defaultFormation();
  const members:HeroId[]=[...v.members];
  return {members,active:isHero(v.active)&&members.includes(v.active)?v.active:members[0]};
}
export function decodeFormation(raw:string|null):Formation{
  try{return validateFormation(JSON.parse(raw??'null'));}catch{return defaultFormation();}
}
export type PartyBlocked='combat'|'movement'|null;
