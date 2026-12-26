import {dragCamera,type CameraSensitivity,type CameraVerticalMode} from './camera-input';
export type PhotoCamera={yaw:number;pitch:number};
export type PhotoContact={id:number;x:number;y:number;dragged:boolean};
export const PHOTO_TAP_SLOP=7;
// Photo mode is an opt-in paused view, never an escape from a live challenge.
export function photoAllowed(paused:boolean,blocked:unknown,windCacheActive:boolean){
  return paused&&!blocked&&!windCacheActive;
}
export function photoMove(camera:PhotoCamera,contact:PhotoContact,id:number,x:number,y:number,inverted:boolean,sensitivity?:CameraSensitivity,vertical?:CameraVerticalMode){
  if(id!==contact.id||!Number.isFinite(x+y))return {camera,contact,changed:false};
  const dx=x-contact.x,dy=y-contact.y;
  if(!contact.dragged&&Math.hypot(dx,dy)<PHOTO_TAP_SLOP)return {camera,contact,changed:false};
  return {camera:dragCamera(camera.yaw,camera.pitch,dx,dy,inverted,sensitivity,vertical),contact:{id,x,y,dragged:true},changed:dx!==0||dy!==0};
}
export function photoTap(contact:PhotoContact|null,id:number,cancelled=false){
  return !!contact&&contact.id===id&&!contact.dragged&&!cancelled;
}

// Close is a confirmed button tap rather than a click synthesized after
// another pointer's capture. The origin remains fixed so a drag out and
// back cannot accidentally close the paused view.
export function photoCloseStart(id:number,x:number,y:number):PhotoContact|null{
  return Number.isFinite(id+x+y)?{id,x,y,dragged:false}:null;
}
export function photoCloseMove(contact:PhotoContact|null,id:number,x:number,y:number):PhotoContact|null{
  if(!contact||contact.id!==id)return contact;
  if(!Number.isFinite(x+y)||Math.hypot(x-contact.x,y-contact.y)>=PHOTO_TAP_SLOP)return {...contact,dragged:true};
  return contact;
}
export function photoCloseRelease(contact:PhotoContact|null,id:number,x:number,y:number,cancelled=false){
  return photoTap(photoCloseMove(contact,id,x,y),id,cancelled);
}

// The paused photo camera uses a separate, bounded optical magnification.
// No camera position, player input, world field or save value is modified.
export const PHOTO_ZOOM_LEVELS=[.75,1,1.25,1.5,2] as const;
export type PhotoZoom=typeof PHOTO_ZOOM_LEVELS[number];
export const DEFAULT_PHOTO_ZOOM:PhotoZoom=1;
export const validatePhotoZoom=(raw:unknown):PhotoZoom=>PHOTO_ZOOM_LEVELS.includes(raw as PhotoZoom)?raw as PhotoZoom:DEFAULT_PHOTO_ZOOM;
export function stepPhotoZoom(current:unknown,direction:-1|0|1):PhotoZoom{
  if(direction===0)return DEFAULT_PHOTO_ZOOM;
  const index=PHOTO_ZOOM_LEVELS.indexOf(validatePhotoZoom(current));
  return PHOTO_ZOOM_LEVELS[Math.max(0,Math.min(PHOTO_ZOOM_LEVELS.length-1,index+direction))];
}
// Convert optical magnification to vertical FOV. The normal photo lens
// returns the exact existing value, without even a rounding arithmetic step.
export function photoLens(base:number,raw:unknown){
  const zoom=validatePhotoZoom(raw);
  return zoom===1||!Number.isFinite(base)||base<=0||base>=Math.PI?base:2*Math.atan(Math.tan(base/2)/zoom);
}

// Pinch is photo-only: two contacts control optical magnification, never
// camera yaw/pitch. Anchor to the starting span and existing zoom level so
// a stationary pair or two-finger translation cannot accumulate drift.
type PinchPoint=Pick<PhotoContact,'id'|'x'|'y'>;
export type PhotoPinch={first:PinchPoint;second:PinchPoint;span:number;zoom:PhotoZoom};
const pinchSpan=(a:PinchPoint,b:PinchPoint)=>Math.max(12,Math.hypot(a.x-b.x,a.y-b.y));
export function beginPhotoPinch(first:PinchPoint,second:PinchPoint,zoom:PhotoZoom):PhotoPinch|null{
  if(first.id===second.id||!Number.isFinite(first.id+first.x+first.y+second.id+second.x+second.y))return null;
  return {first:{id:first.id,x:first.x,y:first.y},second:{id:second.id,x:second.x,y:second.y},span:pinchSpan(first,second),zoom:validatePhotoZoom(zoom)};
}
export function movePhotoPinch(pinch:PhotoPinch,id:number,x:number,y:number){
  if(!Number.isFinite(x+y)||(id!==pinch.first.id&&id!==pinch.second.id))return null;
  const point={id,x,y},next=id===pinch.first.id?{...pinch,first:point}:{...pinch,second:point};
  const magnification=pinch.zoom*pinchSpan(next.first,next.second)/pinch.span;
  // Geometric midpoint is symmetric for zoom-in and zoom-out. Quantize
  // to the same optical steps as the buttons, no new settings/schema.
  let zoom:PhotoZoom=PHOTO_ZOOM_LEVELS[0];
  for(let i=1;i<PHOTO_ZOOM_LEVELS.length;i++){
    if(magnification<Math.sqrt(PHOTO_ZOOM_LEVELS[i-1]*PHOTO_ZOOM_LEVELS[i]))break;
    zoom=PHOTO_ZOOM_LEVELS[i];
  }
  return {pinch:next,zoom};
}
export function photoPinchRemaining(pinch:PhotoPinch,ended:number):PhotoContact|null{
  const point=ended===pinch.first.id?pinch.second:ended===pinch.second.id?pinch.first:null;
  // Re-anchor the remaining finger at its latest position and mark it as
  // a drag, so a pinch release never toggles the photography controls.
  return point?{...point,dragged:true}:null;
}
