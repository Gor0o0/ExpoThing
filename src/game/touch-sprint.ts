export type TouchSprintControl='standard'|'easy'|'manual';
export const DEFAULT_TOUCH_SPRINT:TouchSprintControl='standard';
export const TOUCH_SPRINT_LABEL:Record<TouchSprintControl,string>={standard:'Обычный',easy:'Лёгкий',manual:'По кнопке'};
export const validateTouchSprint=(raw:unknown):TouchSprintControl=>raw==='easy'||raw==='manual'?raw:DEFAULT_TOUCH_SPRINT;
export const nextTouchSprint=(raw:TouchSprintControl):TouchSprintControl=>raw==='standard'?'easy':raw==='easy'?'manual':'standard';

// Button mode arms sprint without synthesizing movement. Match the Game's
// analog movement dead zone, and never leak a touch latch into keyboard Shift.
export function manualSprintRunning(stickX:number,stickY:number,armed:boolean){
  return armed&&Number.isFinite(stickX+stickY)&&Math.hypot(stickX,stickY)>.08;
}

// Keep the established analog movement and knob geometry exactly the same.
// Easy mode moves only the sprint threshold inside the visible joystick
// ring; the small hysteresis prevents repeated walk/run toggles near it.
export function touchStickMotion(dx:number,dy:number,mode:TouchSprintControl,wasRunning=false,manualArmed=false){
  if(!Number.isFinite(dx+dy))return {stickX:0,stickY:0,x:0,y:0,run:false};
  const distance=Math.hypot(dx,dy),r=Math.max(40,distance);
  const run=mode==='manual'?manualSprintRunning(dx/r,dy/r,manualArmed):mode==='easy'?distance>=(wasRunning?32:38):distance>68;
  return {stickX:dx/r,stickY:dy/r,x:dx*37/r,y:dy*37/r,run};
}
