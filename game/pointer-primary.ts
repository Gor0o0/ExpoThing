// Browser Pointer Events only send pointerdown for the first pressed mouse
// button and pointerup for the last. A left release in a button chord is
// instead a pointermove with the primary bit cleared.
export const primaryPointerStart=(button:number)=>button===0;
export function mousePrimaryReleased(pointerType:string,buttons:number){
  return pointerType==='mouse'&&(buttons&1)===0;
}
