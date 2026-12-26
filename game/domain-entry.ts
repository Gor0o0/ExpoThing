import type {Game} from './play';
import type {Point} from './mesh';
import {height} from './island';
import {clamp} from './mesh';

export const DOMAIN_ENTRY_CUT=.34,DOMAIN_ENTRY_END=.76;
const smooth=(t:number)=>{const u=clamp(t);return u*u*(3-2*u);};
const mix=(a:number,b:number,w:number)=>a+(b-a)*w;
const wrap=(t:number)=>Math.atan2(Math.sin(t),Math.cos(t));
export function authoredDomainEntryActive(g:Pick<Game,'riteActive'|'coopTraining'|'time'|'paused'|'air'|'dashLeft'|'ultimateLeft'|'fxEvents'|'rite'>):boolean{
 if(!g.riteActive||g.coopTraining||g.paused||g.air||g.dashLeft>0||g.ultimateLeft>0||g.rite.phase!=='domain')return false;
 for(let i=g.fxEvents.length-1;i>=0;i--){
  const e=g.fxEvents[i];
  if(e.rite?.type==='domain'){const age=g.time-e.time;return age>=0&&age<DOMAIN_ENTRY_END;}
 }
 return false;
}
type EntryCamera={eye:Point;look:Point;lens:number;roll:number};
// Two authored shots fit inside the original .76s opening. The initial
// close view includes the real free palm and face; at the release cut the
// camera reveals the committed remote field then returns to ordinary aim.
// None of the timers or inputs belong to this visual camera.
export function domainEntryFrame(age:number,actor:Point,target:Point,bearing:number,normal:EntryCamera,aspect:number,floor:(x:number,z:number)=>number=height):EntryCamera&{portrait:boolean;returnWeight:number}{
 const [x,y,z]=actor,dx=target[0]-x,dz=target[2]-z,range=Math.hypot(dx,dz);
 if(age<0||age>=DOMAIN_ENTRY_END)return {...normal,portrait:false,returnWeight:0};
 if(age<DOMAIN_ENTRY_CUT){
  const u=smooth(age/DOMAIN_ENTRY_CUT),turn=bearing+.38-.12*u,reach=(aspect<1?2.54:2.24)+.18*(1-u);
  const cx=x+reach*Math.sin(turn),cz=z+reach*Math.cos(turn);
  // Off-axis viewing from the free palm's opposite shoulder keeps the face clear
  // while preserving the original staff and bloom; restrained lens roll.
  const lx=x-.10*Math.cos(bearing)+.09*Math.sin(bearing),lz=z+.10*Math.sin(bearing)+.09*Math.cos(bearing);
  return {eye:[cx,Math.max(y+1.60+.12*u,floor(cx,cz)+.53),cz],look:[lx,y+1.37+.06*u,lz],lens:.69+.08*u,roll:-.045+.08*u,portrait:true,returnWeight:1};
 }
 const u=smooth((age-DOMAIN_ENTRY_CUT)/(DOMAIN_ENTRY_END-DOMAIN_ENTRY_CUT)),w=1-u;
 const theta=bearing+Math.PI-.46,normalHeading=Math.atan2(normal.eye[0]-normal.look[0],normal.eye[2]-normal.look[2]);
 const turn=normalHeading+w*wrap(theta-normalHeading);
 const reach=mix(Math.hypot(normal.eye[0]-normal.look[0],normal.eye[2]-normal.look[2]),7.0+.29*range,w);
 const lx=mix(normal.look[0],x+.44*dx,w),lz=mix(normal.look[2],z+.44*dz,w),ly=mix(normal.look[1],y+2.14+.24*(target[1]-y),w);
 const cx=lx+reach*Math.sin(turn),cz=lz+reach*Math.cos(turn);
 return {eye:[cx,Math.max(mix(normal.eye[1],y+1.82,w),floor(cx,cz)+.53),cz],look:[lx,ly,lz],lens:mix(normal.lens,1.08,w),roll:normal.roll+.04*w,portrait:false,returnWeight:w};
}
// The original palm bloom stays attached to the existing free-hand rig.
// Add only a small preparatory glance and opening release, with exact
// zero endpoints so live choice gestures and locomotion keep authority.
export function domainEntryGesture(age:number,still=1){
 const weight=smooth(age/.08)*(1-smooth((age-.39)/.27))*clamp(still);
 const present=smooth((age-.025)/.15),release=smooth((age-.19)/.15)*(1-smooth((age-.39)/.27));
 return {weight,present,release,headX:(.07-.15*present+.20*release)*weight,headYaw:(-.22*present+.12*release)*weight,lean:(-.10*present+.10*release)*weight};
}
