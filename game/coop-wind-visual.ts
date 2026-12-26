import {Mesh,type Point,TAU} from './mesh';
import {band,ray} from './light';
import {WIND_PADS} from './coopRoom';
import type {CoopWind} from './coop';
// Two lightweight, temporary stone-blue wind rings, with distinct owner
// colours and a shared luminous gate only when the host opens the relay.
export function coopWindGeometry(m:Mesh,wind:CoopWind,time:number){
  m.clear();
  const open=wind.openMs>0,colors=[0x88e9ff,0xffe6a5];
  for(const [i,p] of WIND_PADS.entries()){
    const owner=wind.pads[i],active=owner!==null,c=active?colors[owner]:0x98bdb7,edge=active?0x286ca2:0x507e80;
    const at=(a:number,r:number,y:number):Point=>[p.x+Math.cos(a)*r,p.y+y,p.z+Math.sin(a)*r];
    for(let k=0;k<32;k++){
      const a=TAU*k/32,b=TAU*(k+1)/32;
      band(m,at(a,.92,.13),at(b,.92,.13),at(b,1.10,.13),at(a,1.10,.13),c,edge,.85,.85,.12,.12);
      if(active&&k%2===0){
        const u=(k/32+time*.4)%1,h=.24+u*1.6;
        ray(m,at(a,.56,h),at(b,.56,h+.05),.025,.025,.7,.7,edge,c,3);
      }
    }
    // A tall marker remains readable when looking down toward the pad.
    for(let k=0;k<4;k++){
      const a=k*TAU/4+time*(active?.65:.12);
      ray(m,at(a,.78,.20),at(a,.40,active?1.50:.84),.038,.018,.8,.2,edge,c,3);
    }
  }
  if(open){
    // A temporary wind arch, not a portal/teleport or progression reward.
    const fade=Math.min(1,wind.openMs/600),at=(a:number,r:number):Point=>[Math.cos(a)*r,3.8+Math.sin(a)*r,18.55];
    for(let i=0;i<32;i++){
      const a=Math.PI*i/32,b=Math.PI*(i+1)/32;
      band(m,at(a,1.48),at(b,1.48),at(b,1.75),at(a,1.75),0xfff0ac,0x68e4ed,fade*.9,fade*.9,fade*.12,fade*.12);
      if(i%4===0)ray(m,at(a,1.60),at(b,1.60),.04,.04,fade,fade,0x9be1fc,0xfff6d5,3);
    }
    for(let i=0;i<5;i++){
      const x=-1.05+i*.525,h=.28+((time*.48+i*.19)%1)*1.05;
      ray(m,[x,3.86,18.55],[x,3.86+h,18.55],.012,.045,fade*.25,fade*.75,0x72d9f9,0xfff2c8,3);
    }
  }
  return m.finish();
}
