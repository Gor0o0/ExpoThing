import {height} from './island';
import {clamp,Mesh,mix,TAU,type Point} from './mesh';

// A real shallow coastal channel; the old inland trail never closes.
export const TIDE_STONE={x:43,z:21.1,r:1.42,top:1.60,rest:-.35} as const;
export const TIDE_BANKS=[[43,18.75],[42.5,23.5]] as const;
export const TIDE_RISE=.9,TIDE_HOLD=10,TIDE_SINK=.75,TIDE_SAFETY=8;
export function tideBankNearby(x:number,y:number,z:number){
  if(!Number.isFinite(x+y+z)||Math.abs(y-height(x,z))>.18)return false;
  return TIDE_BANKS.some(([a,b])=>Math.hypot(x-a,z-b)<1.02);
}
function ease(t:number){const u=clamp(t);return u*u*(3-2*u);}
export function tideStoneTop(age:number,sinkingAge:number){
  if(age<0||!Number.isFinite(age))return TIDE_STONE.rest;
  const t=ease(age/TIDE_RISE)*(1-ease(sinkingAge/TIDE_SINK));
  return TIDE_STONE.rest+(TIDE_STONE.top-TIDE_STONE.rest)*t;
}
export function tideStoneSupport(x:number,z:number,y:number,top:number){
  return Number.isFinite(x+z+y+top)&&top>=TIDE_STONE.top-.002&&y>=top-.065&&Math.hypot(x-TIDE_STONE.x,z-TIDE_STONE.z)<TIDE_STONE.r?top:-Infinity;
}
// Irregular rounded layered slate, with a planar solid cap. Physics uses
// the inscribed radius, never the outer decorative rock bevel. The whole
// mesh is translated together, keeping cap and physical surface matched.
export function tideStoneMesh(m:Mesh,top:number){
  m.clear();if(top<=TIDE_STONE.rest+.002)return;
  const {x,z,r}=TIDE_STONE;
  const n=14,ring=(i:number,rad:number,Y:number):Point=>{
    const a=TAU*i/n,k=1+.07*Math.sin(a*3)+.025*Math.cos(a*5);
    return [x+rad*k*Math.cos(a),Y,z+rad*k*Math.sin(a)];
  };
  for(let i=0;i<n;i++){
    const j=i+1,c=mix(0x677a7c,0xa0aaa1,.5+.24*Math.cos(i*.9));
    const a=ring(i,r*1.14,top),b=ring(j,r*1.14,top),d=ring(i,r*1.22,top-.24),e=ring(j,r*1.22,top-.24),f=ring(i,r*1.15,top-.69),g=ring(j,r*1.15,top-.69),h=ring(i,r*.85,top-1.10),k=ring(j,r*.85,top-1.10);
    m.tri([x,top,z],a,b,mix(c,0xc0c6a9,.22),c,mix(c,0x829490,.14));
    m.quad(a,b,e,d,c,mix(c,0x455f65,.38));
    m.quad(d,e,g,f,mix(c,0x314f58,.35),mix(c,0x50636c,.42));
    m.quad(f,g,k,h,mix(c,0x5f7777,.46),0x445d68);
  }
}
