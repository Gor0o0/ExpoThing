import { height } from './island';
import { type Point,Mesh,TAU } from './mesh';
import { band,ray } from './light';

type Gate={x:number;z:number};
// Exactly matches the real stone arch's spring and ground fitting.
export function travelGateCenter(g:Gate):Point{
  const spring=Math.max(height(g.x-2,g.z),height(g.x+2,g.z),height(g.x,g.z))+2.15;
  return [g.x,spring-.47,g.z-.02];
}
// A light opening rather than an opaque portal surface; the landscape
// remains clearly visible behind the stone frame.
export function travelGateRim(){
  const m=new Mesh();
  const P=(u:number,w:number):Point=>[(1.6+w)*Math.sin(u),(1.70+w)*Math.cos(u),0];
  for(let i=0;i<48;i++){
    const a=TAU*i/48,b=TAU*(i+1)/48;
    const fa=.72+.20*Math.sin(a*2),fb=.72+.20*Math.sin(b*2);
    band(m,P(a,-.15),P(b,-.15),P(b,0),P(a,0),0x2989bb,0xb7ffe9,0,0,fb*.64,fa*.64);
    ray(m,P(a,0),P(b,0),.019,.019,fa,fb,0x55c5cc,0xdffff8,3.8);
    band(m,P(a,0),P(b,0),P(b,.095),P(a,.095),0xcaffef,0x57b8d2,fa*.46,fb*.46,0,0);
  }
  return m;
}
export function travelGateFlow(){
  const m=new Mesh();
  // Two opposed curling streamlets rotate gently within the opening;
  // their maximum radius remains inside the narrowest part of the arch.
  for(let k=0;k<2;k++){
    const P=(q:number,w:number):Point=>{
      const a=k*Math.PI+q*Math.PI*1.17,r=.20+1.10*q+w*Math.sin(q*Math.PI);
      return [r*Math.cos(a),r*Math.sin(a),.018];
    };
    for(let i=0;i<28;i++){
      const a=i/28,b=(i+1)/28,fa=.55*Math.sin(a*Math.PI)**.65,fb=.55*Math.sin(b*Math.PI)**.65;
      band(m,P(a,-.26),P(b,-.26),P(b,0),P(a,0),0x4777bf,0xa0e9ef,0,0,fb*.62,fa*.62);
      ray(m,P(a,0),P(b,0),.014,.014,fa,fb,0x6bb8de,0xd9fff3,3.4);
      band(m,P(a,0),P(b,0),P(b,.16),P(a,.16),0x9cfff2,0x5ca7dc,fa*.38,fb*.38,0,0);
    }
  }
  return m;
}
