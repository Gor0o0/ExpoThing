export type TouchStickOrigin='fixed'|'relative';
export const DEFAULT_TOUCH_STICK_ORIGIN:TouchStickOrigin='fixed';
export const TOUCH_STICK_ORIGIN_LABEL:Record<TouchStickOrigin,string>={fixed:'Центр',relative:'Касание'};
export const validateTouchStickOrigin=(raw:unknown):TouchStickOrigin=>raw==='relative'?'relative':DEFAULT_TOUCH_STICK_ORIGIN;
export const nextTouchStickOrigin=(mode:TouchStickOrigin):TouchStickOrigin=>mode==='relative'?'fixed':'relative';
// Relative gives a neutral first touch and a stable origin until that
// exact pointer releases. The caller retains its existing touch region,
// ownership, center geometry, analog motion, and sprint policy.
export function touchStickAnchor(mode:TouchStickOrigin,x:number,y:number,centerX:number,centerY:number){
  return mode==='relative'&&Number.isFinite(x+y)?{x,y}:{x:centerX,y:centerY};
}
