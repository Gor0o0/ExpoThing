import {Mesh,type Point,TAU,clamp} from './mesh';
import {band,ray,flare} from './light';
import type {CoopBasicVisual} from './coop';

// Small training-only overlay: host-owned windup/target and Yuki's three
// distinct medium-range beam shapes. Lissa's actual release uses existing
// authored crescent/return/crossing/prism effects, not a second local hit.
function ring(m:Mesh,x:number,y:number,z:number,r:number,w:number,alpha:number,edge:number,core:number,n=24){
  const p=(a:number,s:number):Point=>[x+Math.cos(a)*s,y,z+Math.sin(a)*s];
  for(let i=0;i<n;i++){
    const a=TAU*i/n,b=TAU*(i+1)/n;
    band(m,p(a,r-w),p(b,r-w),p(b,r),p(a,r),edge,core,0,0,alpha,alpha);
    band(m,p(a,r),p(b,r),p(b,r+w),p(a,r+w),core,edge,alpha,alpha,0,0);
  }
}
function line(m:Mesh,a:Point,b:Point,alpha:number){ray(m,a,b,.018,.018,alpha,alpha,0x307bef,0xb9f9ff,3);}
export function coopBasicGeometry(m:Mesh,basics:readonly CoopBasicVisual[]){
  m.clear();
  for(const b of basics){
    const u=clamp(b.progress),charging=b.phase==='charge',fade=charging?.30+.55*u:Math.pow(1-u,1.35);
    const {x,y,z}=b.center,target:Point=[x,y+.82,z];
    if(fade<.005)continue;
    if(b.hero===0){
      if(!charging||b.step<3)continue;
      // Exact committed center and host footprint, same on both screens.
      const forward=(f:number,s:number):Point=>[x+f*Math.sin(b.angle)-s*Math.cos(b.angle),y+.12,z+f*Math.cos(b.angle)+s*Math.sin(b.angle)];
      const points=b.step===3?[forward(-2.65,-6.4),forward(2.65,-6.4),forward(2.65,6.4),forward(-2.65,6.4)]
        :[forward(4.25,0),forward(0,4.25),forward(-4.25,0),forward(0,-4.25)];
      for(let i=0;i<4;i++)line(m,points[i],points[(i+1)%4],fade*.70);
      ring(m,x,y+.16,z,.65+.32*u,.026,fade,0x4086ed,0xdafbff,16);
      continue;
    }
    const edge=0x9ca9fb,core=0xfffbea,gold=0xf5c15f;
    const dx=x-b.origin.x,dz=z-b.origin.z,d=Math.hypot(dx,dz)||1,nx=-dz/d,nz=dx/d;
    const spread=b.step===3?.48:.29,w=charging?.012:.045+(.012*b.step);
    for(const side of [-1,1]){
      const source:Point=[b.origin.x+nx*spread*side,b.origin.y+1.05,b.origin.z+nz*spread*side];
      const cross=b.step===2?-side:side;
      const end:Point=b.step===3?target:[x+nx*.22*cross,y+.82,z+nz*.22*cross];
      // Pair → crossed pair → converging concentrated third strike.
      ray(m,source,end,w,w*.65,fade*(charging?.45:1),fade,edge,core,3.8);
      if(!charging&&b.step>=2)flare(m,end,[nx,0,nz],(.22+.12*b.step)*(1-u)+.06,fade*.9,gold,core,1.15);
    }
    if(b.step===3){
      ray(m,[b.origin.x,b.origin.y+1.15,b.origin.z],target,charging?.012:.095,charging?.018:.075,fade,fade,gold,core,4);
      ring(m,x,y+.12,z,.36+1.08*(charging?u:1+u),.045,fade*.8,gold,core);
      if(!charging)flare(m,target,[nx,0,nz],.64*(1-u)+.14,fade,gold,core,1.4);
    }
  }
  return m.finish();
}
