import {height,forestLinkNorth,northArchTrail} from './island';
import {clamp,Mesh,mix,TAU,type Point} from './mesh';

// A temporary tailwind follows the existing walkable northern forest
// shortcut. Nothing is unlocked or saved: the ordinary trail is always open.
export const WIND_FLOWER={x:-12.15,z:-30.3,r:1.55,height:1.10} as const;
export const FLOWER_WIND_SECONDS=12,FLOWER_WIND_HALF_WIDTH=.78,FLOWER_WIND_BOOST=.28;
export const FLOWER_WIND_ROUTE=[[-13.3,-30.35],...forestLinkNorth,...northArchTrail.slice(6,8)];
const segments=FLOWER_WIND_ROUTE.slice(1).map(([x,z],i)=>{
  const [a,b]=FLOWER_WIND_ROUTE[i],len=Math.hypot(x-a,z-b);return {x:a,z:b,dx:(x-a)/len,dz:(z-b)/len,len,start:0};
});
let length=0;for(const s of segments){s.start=length;length+=s.len;}
export const FLOWER_WIND_LENGTH=length;
export function flowerWindNearby(x:number,y:number,z:number){
  return Number.isFinite(x+y+z)&&Math.hypot(x-WIND_FLOWER.x,z-WIND_FLOWER.z)<=WIND_FLOWER.r&&Math.abs(y-height(x,z))<.20;
}
function ease(t:number){const u=clamp(t);return u*u*(3-2*u);}
// Nearest centerline segment, deterministic tie break. At a junction use
// the segment that is most aligned with the actual movement direction.
export function flowerWindStrength(x:number,z:number,angle:number){
  if(!Number.isFinite(x+z+angle)||x>-12.5||x<-23.2||z>-29||z<-35.3)return 0;
  let power=0;
  for(const s of segments){
    const u=clamp((x-s.x)*s.dx+(z-s.z)*s.dz,0,s.len),e=Math.hypot(x-s.x-u*s.dx,z-s.z-u*s.dz);
    if(e>=FLOWER_WIND_HALF_WIDTH)continue;
    const alignment=Math.sin(angle)*s.dx+Math.cos(angle)*s.dz;
    const distance=s.start+u,ends=ease((distance+.2)/.60)*ease((length-distance)/.92);
    power=Math.max(power,ease(1-e/FLOWER_WIND_HALF_WIDTH)*ease((alignment-.35)/.50)*ends);
  }
  return power;
}
export function flowerWindRouteAt(distance:number){
  const d=clamp(distance,0,length),s=segments.find(v=>d<=v.start+v.len)??segments[segments.length-1],u=d-s.start;
  return {x:s.x+s.dx*u,z:s.z+s.dz*u,dx:s.dx,dz:s.dz};
}
export function flowerWindEnvelope(age:number){return age>=0&&age<FLOWER_WIND_SECONDS?ease(age/.45)*ease((FLOWER_WIND_SECONDS-age)/.65):0;}
// A single terrain-following batch of animated petals, with a small spiral
// above the carved flower. Curves and color gradients are authored, not a
// collectible or a new target. No geometry at all while inactive.
export function flowerWindMesh(m:Mesh,age:number){
  m.clear();const envelope=flowerWindEnvelope(age);if(envelope<=.001)return 0;
  const {x,z,height:top}=WIND_FLOWER,y=height(x,z)+top;
  function petal(X:number,Y:number,Z:number,a:number,size:number,tilt:number,c:number){
    if(size<.006)return;
    const dx=Math.cos(a),dz=Math.sin(a),sx=-dz,sz=dx;
    const p=(u:number,v:number,h:number):Point=>[X+size*(u*dx+v*sx),Y+size*(h+u*tilt),Z+size*(u*dz+v*sz)];
    const A=p(-1,0,0),B=p(-.10,.48,.15),C=p(.95,0,.24),D=p(-.13,-.45,.04),K=p(.03,0,.41),edge=mix(c,0xd1edb2,.6);
    // Magic material uses the wind channel as its opacity mask. Supply
    // all three vertex weights, not the ordinary unweighted terrain tri.
    const tri=(a:Point,b:Point,k:Point,ca:number,cb:number,ck:number)=>{
      m.vertex(a,ca,.72);m.vertex(b,cb,.72);m.vertex(k,ck,1);
    };
    tri(A,B,K,edge,c,0xfff0ba);tri(B,C,K,c,edge,0xfff0ba);tri(C,D,K,edge,c,0xd6e9a1);tri(D,A,K,c,edge,0xd6e9a1);
  }
  for(let i=0;i<16;i++){
    const u=(age*.58+i/16)%1,a=age*2.35+i*2.399,r=.20+u*.88;
    petal(x+Math.sin(a)*r,y+.12+u*1.25,z+Math.cos(a)*r,a+.7,.15*envelope*Math.sin(Math.PI*u),Math.sin(a)*.37,i%3===0?0xffd68c:0x9fe0bb);
  }
  // No teleporting bright dots: all flowing leaves enter beside the flower
  // and dissolve near the final bend. Staggered along one shared route.
  for(let i=0;i<32;i++){
    const u=(age*.68+i/32)%1,d=u*length,at=flowerWindRouteAt(d),phase=age*3.1+i*2.399;
    const drift=Math.sin(phase)*.52,px=at.x-at.dz*drift,pz=at.z+at.dx*drift;
    const fade=ease(u/.06)*ease((1-u)/.12),py=height(px,pz)+.56+.31*Math.sin(phase+.8)+.22*Math.sin(u*Math.PI);
    petal(px,py,pz,Math.atan2(at.dz,at.dx)+.30*Math.sin(phase),(.10+.045*Math.sin(i*1.7))*envelope*fade,.35*Math.sin(phase),i%4===0?0xffe6a3:0x90d6b3);
  }
  // Three fine, flowing streaks in the same corridor, split per path bend.
  for(let j=0;j<3;j++)for(let i=0;i<36;i++){
    const u=i/36,v=(i+1)/36,beat=.54+.46*Math.sin(u*TAU*3-age*5+j*2),width=.032*envelope*ease(u/.12)*ease((1-v)/.13)*beat;
    if(width<.003)continue;
    const edge=(q:number,side:number):Point=>{
      const p=flowerWindRouteAt(q*length),offset=(j-1)*.39+.09*Math.sin(q*TAU*2-age*3+j),X=p.x-p.dz*offset,Z=p.z+p.dx*offset;
      return [X-p.dz*side*width,height(X,Z)+.28+.07*Math.sin(q*TAU+age+j),Z+p.dx*side*width];
    };
    const a=edge(u,-1),b=edge(v,-1),c=edge(v,1),d=edge(u,1),color=j===1?0xc1e6c1:0x83cdb6;
    m.vertex(a,color,.60);m.vertex(b,color,.65);m.vertex(c,0xe8edbd,.85);
    m.vertex(c,0xe8edbd,.85);m.vertex(d,0xe8edbd,.80);m.vertex(a,color,.60);
  }
  return envelope;
}
