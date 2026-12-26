// Confirm a local action on release, never on pointer down. Unlike a
// browser-generated click, this survives the previous camera capture.
export const WORLD_ACTION_TAP_SLOP=7;
export type WorldActionContact={id:number;x:number;y:number;scope:string;cancelled:boolean};
export function worldActionStart(id:number,x:number,y:number,scope:string):WorldActionContact|null{
  return Number.isFinite(id+x+y)?{id,x,y,scope,cancelled:false}:null;
}
export function worldActionMove(contact:WorldActionContact|null,id:number,x:number,y:number){
  if(!contact||contact.id!==id)return contact;
  if(!Number.isFinite(x+y)||Math.hypot(x-contact.x,y-contact.y)>=WORLD_ACTION_TAP_SLOP)return {...contact,cancelled:true};
  return contact;
}
export function worldActionRelease(contact:WorldActionContact|null,id:number,x:number,y:number,scope:string,enabled:boolean,cancelled=false){
  const next=worldActionMove(contact,id,x,y);
  return !!next&&next.id===id&&next.scope===scope&&enabled&&!next.cancelled&&!cancelled;
}
