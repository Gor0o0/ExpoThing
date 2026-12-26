import {height} from './island';
import {Mesh,TAU,type Point} from './mesh';

// Optional two-way wind paths between connected real land. Both vents
// are beside, never on, existing walking trails. Landing marks are
// suggestions only: steering remains entirely with the player.
export const TERRACE_WIND_ROUTES=[
  {id:'terrace-wind-east',name:'Поток к террасам',short:'К террасам',x:62.5,z:-22.75,r:1.15,gain:9,landing:{x:62,z:-43.9}},
  {id:'terrace-wind-north',name:'Поток к нагорью',short:'К нагорью',x:59.9,z:-43.55,r:.90,gain:8,landing:{x:60.25,z:-24.25}},
] as const;
export const TERRACE_CURRENTS=TERRACE_WIND_ROUTES.map(p=>{
  const floor=height(p.x,p.z);
  // Match real terrain even at the slightly sloping wind inlet. The
  // lowest local sample lets an ordinary grounded approach enter.
  let lo=floor;
  for(let k=1;k<=2;k++)for(let i=0;i<32;i++){
    const a=TAU*i/32,r=p.r*k/2;
    lo=Math.min(lo,height(p.x+Math.sin(a)*r,p.z+Math.cos(a)*r));
  }
  return {x:p.x,z:p.z,r:p.r,base:lo-.15,top:floor+p.gain};
});
export function terraceWindNearby(x:number,y:number,z:number){
  if(!Number.isFinite(x+y+z)||x<56||x>66||z< -47||z> -19)return -1;
  return TERRACE_CURRENTS.findIndex(c=>Math.hypot(x-c.x,z-c.z)<=c.r+.75&&y>=c.base-.25&&y<c.top+2.2);
}
// Pale stone windrose and a directional engraving, sampled on the actual
// terrain. Nothing protrudes into collision; walking trails remain clear.
export function terraceWindMarkerMesh(i:number){
  const m=new Mesh(),p=TERRACE_WIND_ROUTES[i],floor=height(p.x,p.z);
  const a=Math.atan2(p.landing.x-p.x,p.landing.z-p.z),r=p.r;
  const at=(u:number,v:number):Point=>{
    const x=(Math.cos(a)*u+Math.sin(a)*v)*r,z=(-Math.sin(a)*u+Math.cos(a)*v)*r;
    return [x,height(p.x+x,p.z+z)-floor+.065,z];
  };
  const arc=(t:number,d:number)=>at(Math.sin(t)*d,Math.cos(t)*d);
  for(let j=0;j<20;j++){
    const t=j*TAU/20,b=(j+1)*TAU/20-.035;
    m.quad(arc(t,.79),arc(b,.79),arc(b,.93),arc(t,.93),0x6bb8b7,j%5===0?0xffe6a4:0xd9f4d5);
  }
  // Forward arrow points to the opposite region, not a required route.
  m.quad(at(-.10,-.58),at(.10,-.58),at(.10,.23),at(-.10,.23),0x8cdfd3,0xe2f8d6);
  m.tri(at(-.36,.18),at(.36,.18),at(0,.72),0x92e4d7,0x92e4d7,0xffe3a1);
  return m;
}
