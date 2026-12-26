import { clamp } from './mesh';

// True is the new default requested for touch and mouse. False restores
// the previous version's direction on both axes.
export const DEFAULT_CAMERA_INVERTED = true;

// Keep the old combined direction as the horizontal master preference.
// A separate optional vertical override can follow it or lock one axis.
export const CAMERA_VERTICAL_MODES=['linked','inverted','normal'] as const;
export type CameraVerticalMode=typeof CAMERA_VERTICAL_MODES[number];
export const DEFAULT_CAMERA_VERTICAL:CameraVerticalMode='linked';
export const CAMERA_VERTICAL_LABEL:Record<CameraVerticalMode,string>={linked:'Как X',inverted:'ВКЛ',normal:'ВЫКЛ'};
export function validateCameraVertical(raw:unknown):CameraVerticalMode{
  return raw==='inverted'||raw==='normal'?raw:DEFAULT_CAMERA_VERTICAL;
}
export function nextCameraVertical(current:CameraVerticalMode):CameraVerticalMode{
  return CAMERA_VERTICAL_MODES[(CAMERA_VERTICAL_MODES.indexOf(validateCameraVertical(current))+1)%CAMERA_VERTICAL_MODES.length];
}
export function verticalInversion(horizontal:boolean,mode:CameraVerticalMode){
  const valid=validateCameraVertical(mode);return valid==='linked'?horizontal:valid==='inverted';
}
export const CAMERA_SENSITIVITY = ['low','normal','high'] as const;
export type CameraSensitivity=typeof CAMERA_SENSITIVITY[number];
export const DEFAULT_CAMERA_SENSITIVITY:CameraSensitivity='normal';
export const CAMERA_SENSITIVITY_LABEL:Record<CameraSensitivity,string>={low:'Низкая',normal:'Средняя',high:'Высокая'};
const CAMERA_DRAG_SCALE:Record<CameraSensitivity,number>={low:.65,normal:1,high:1.45};
export function validateCameraSensitivity(raw:unknown):CameraSensitivity{
  return raw==='low'||raw==='high'||raw==='normal'?raw:DEFAULT_CAMERA_SENSITIVITY;
}
export function nextCameraSensitivity(current:CameraSensitivity):CameraSensitivity{
  return CAMERA_SENSITIVITY[(CAMERA_SENSITIVITY.indexOf(validateCameraSensitivity(current))+1)%CAMERA_SENSITIVITY.length];
}

export function dragCamera(yaw: number, pitch: number, dx: number, dy: number, inverted: boolean, sensitivity:CameraSensitivity=DEFAULT_CAMERA_SENSITIVITY,vertical:CameraVerticalMode=DEFAULT_CAMERA_VERTICAL) {
  const sign = inverted ? 1 : -1,verticalSign=verticalInversion(inverted,vertical)?1:-1;
  const scale=CAMERA_DRAG_SCALE[validateCameraSensitivity(sensitivity)];
  dx*=scale;dy*=scale;
  return {yaw: yaw + sign * dx * .006, pitch: clamp(pitch + verticalSign * dy * .005, -.12, 1.02)};
}

// Explicit exploration-only recenter. World movement is camera relative, so
// the caller cancels this short transition before accepting any movement.
export const CAMERA_CENTER_SECONDS=.32,DEFAULT_CAMERA_PITCH=.128;
export type CameraCenter={fromYaw:number;fromPitch:number;toYaw:number;elapsed:number};
export function cameraCenterAllowed(paused:boolean,blocked:unknown,movement:number){
  return !paused&&!blocked&&Number.isFinite(movement)&&movement>=0&&movement<=.08;
}
export function beginCameraCenter(yaw:number,pitch:number,face:number):CameraCenter|null{
  if(!Number.isFinite(yaw+pitch+face))return null;
  const delta=Math.PI-face-yaw,angle=Math.atan2(Math.sin(delta),Math.cos(delta));
  if(Math.abs(angle)<.001&&Math.abs(pitch-DEFAULT_CAMERA_PITCH)<.001)return null;
  return {fromYaw:yaw,fromPitch:pitch,toYaw:yaw+angle,elapsed:0};
}
export function advanceCameraCenter(center:CameraCenter,dt:number){
  const elapsed=Math.min(CAMERA_CENTER_SECONDS,center.elapsed+Math.max(0,Number.isFinite(dt)?dt:0));
  const u=elapsed/CAMERA_CENTER_SECONDS,s=u*u*(3-2*u);
  return {yaw:center.fromYaw+(center.toYaw-center.fromYaw)*s,pitch:center.fromPitch+(DEFAULT_CAMERA_PITCH-center.fromPitch)*s,
    next:elapsed<CAMERA_CENTER_SECONDS?{...center,elapsed}:null};
}
