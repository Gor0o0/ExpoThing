import {Mesh,type Point,TAU} from './mesh';
import {band,ray} from './light';
import type {CoopPing} from './coop';
const arrows=['↓','↘','→','↗','↑','↖','←','↙'];
export type CoopPingGuide={arrow:string;distance:number;remainingMs:number};
export function coopPingGuide(ping:CoopPing|undefined,pose:{x:number;z:number},yaw:number):CoopPingGuide|null{
 if(!ping)return null;
 const dx=ping.x-pose.x,dz=ping.z-pose.z,bearing=Math.atan2(dx,dz)+(Number.isFinite(yaw)?yaw:0);
 return {arrow:arrows[((Math.round(bearing/(Math.PI/4))%8)+8)%8],distance:Math.hypot(dx,dz),remainingMs:ping.remainingMs};
}
// Small, temporary marker anchored exactly to the accepted owner position,
// no terrain changes, no entity or collision. Both marks share one draw.
export function coopPingGeometry(m:Mesh,pings:readonly CoopPing[],time:number){
 m.clear();
 const t=Number.isFinite(time)?time:0;
 for(const p of pings){
  const c=p.actor===0?0xffcd86:0xa8e9ff,edge=p.actor===0?0xb46a32:0x327da4;
  const fade=Math.min(1,p.remainingMs/600),at=(a:number,r:number,y:number):Point=>[p.x+Math.cos(a)*r,p.y+y,p.z+Math.sin(a)*r];
  for(let i=0;i<16;i++){
   const a=TAU*i/16,b=TAU*(i+1)/16;
   band(m,at(a,.31,.16),at(b,.31,.16),at(b,.43,.16),at(a,.43,.16),c,edge,.85*fade,.85*fade,.12*fade,.12*fade);
  }
  ray(m,[p.x,p.y+.21,p.z],[p.x,p.y+2.55,p.z],.044,.012,.88*fade,.23*fade,edge,c,4);
  const mid=2.31+.075*Math.sin(t*3);
  for(let i=0;i<4;i++){
   const a=t*.65+i*TAU/4,b=a+TAU/4;
   band(m,at(a,.23,mid),at(b,.23,mid),at(b+TAU/8,0,mid+.32),at(a+TAU/8,0,mid+.32),c,edge,.88*fade,.88*fade,.50*fade,.50*fade);
   band(m,at(b,.23,mid),at(a,.23,mid),at(a,0,mid-.32),at(b,0,mid-.32),c,edge,.88*fade,.88*fade,.18*fade,.18*fade);
  }
 }
 return m.finish();
}
