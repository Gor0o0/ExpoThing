import { Mesh, Point, TAU, clamp, mix } from './mesh';
import { smooth, ULT_DURATION } from './animation';
import { drawRift, drawSeam, WORLD_RETURN } from './rift';
import { drawStorm } from './storm';
import { drawStroke } from './duel';
import { plungeColumn, plungeCharge, launchGlyphs, recallShadow, recallCrest, shadowSword, incomingSealBlade, type RecallCharge } from './dive';
import { effectGroundY } from './placement';
import { height } from './island';
import { ray, flare as starFlare, splinter } from './light';

export { effectGroundY } from './placement';
export { plungeColumn } from './dive';
export { gateBeat, prismBeat } from './duel';

export type WindEvent={id:number;kind:'slash'|'hit'|'dash'|'ultimate'|'burst'|'plunge'|'plungecharge'|'skill'|'skillburst'|'shadow'|'recall'|'recallburst'|'heavy'|'heavystrike'|'counter'|'counterstrike'|'perfectdodge';time:number;x:number;y:number;z:number;angle:number;combo:number;variant?:number;target?:Point;preparedAt?:number;shadowOrigin?:{time:number;angle:number}};
export function effectLifetime(e:WindEvent){return e.kind==='ultimate'?ULT_DURATION+1.35:e.kind==='burst'?2.4:e.kind==='plunge'?1.15:e.kind==='plungecharge'?.64:e.kind==='skill'?1.25:e.kind==='skillburst'?1.5:e.kind==='shadow'?9:e.kind==='recall'?.95:e.kind==='recallburst'?1.3:e.kind==='heavy'?.85:e.kind==='heavystrike'?1.05:e.kind==='perfectdodge'?.58:e.kind==='counter'?.53:e.kind==='counterstrike'?1.12:e.kind==='slash'?(e.combo>=3?1.35:.88):e.kind==='dash'?.78:.66;}
export function effectPosition(e:WindEvent,t:number):Point{
  const age=Math.max(0,t-e.time);
  const travel=e.kind==='slash'?(.35+age*(e.combo===3?2.0:3.0)):0;
  return [e.x+Math.sin(e.angle)*travel,e.y,e.z+Math.cos(e.angle)*travel];
}
const lerp=(a:Point,b:Point,t:number):Point=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
const delta=(a:Point,b:Point)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
const noise=(n:number)=>{const a=Math.sin(n*127.1+41.7)*43758.5453;return a-Math.floor(a);};
type Sample={time:number;chain:number;a:Point;b:Point;weight?:number;};

// Smooth cross-section with a luminous core. We store the opacity in the
// existing mesh weight channel consumed by the wind shader.
function quad(m:Mesh,a:Point,b:Point,c:Point,d:Point,ca:number,cb:number,wa:number,wb:number,wc:number,wd:number){
  m.vertex(a,ca,wa);m.vertex(b,ca,wb);m.vertex(c,cb,wc);
  m.vertex(c,cb,wc);m.vertex(d,cb,wd);m.vertex(a,ca,wa);
}
// A saturated border survives direct daylight and gives a luminous edge
// a legible silhouette without relying on broad screen bloom.
function edgeLine(m:Mesh,a:Point,b:Point,width:number,alpha:number,col=0x5daaff){
  const v:Point=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],len=Math.hypot(...v)||1,h=Math.hypot(v[0],v[2]);
  const U:Point=h>1e-4?[-v[2]/h,0,v[0]/h]:[1,0,0];
  const V:Point=[(v[1]*U[2]-v[2]*U[1])/len,(v[2]*U[0]-v[0]*U[2])/len,(v[0]*U[1]-v[1]*U[0])/len];
  for(const axis of [U,V])for(const side of [-1,1]){
    const p=(o:Point,r:number):Point=>[o[0]+axis[0]*r*side,o[1]+axis[1]*r*side,o[2]+axis[2]*r*side];
    quad(m,p(a,.26*width),p(b,.26*width),p(b,width),p(a,width),col,0x263cac,alpha*.98,alpha*.98,alpha*.84,alpha*.84);
    quad(m,p(a,width),p(b,width),p(b,1.35*width),p(a,1.35*width),0x263cac,col,alpha*.84,alpha*.84,0,0);
    quad(m,p(a,0),p(b,0),p(b,.26*width),p(a,.26*width),0xf0faff,col,alpha,alpha,alpha*.98,alpha*.98);
  }
}
// Bright cyan filaments on a narrow blue foundation: daylight should
// not wash the luminous edge into a dark, double-edged plastic strip.
function cyanFilament(m:Mesh,a:Point,b:Point,width:number,alpha:number,warm=false){
  const v:Point=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],len=Math.hypot(...v)||1,h=Math.hypot(v[0],v[2]);
  const U:Point=h>1e-4?[-v[2]/h,0,v[0]/h]:[1,0,0];
  const V:Point=[(v[1]*U[2]-v[2]*U[1])/len,(v[2]*U[0]-v[0]*U[2])/len,(v[0]*U[1]-v[1]*U[0])/len];
  const bands=[0,.27,.68,1.30,2.4], colors=warm?[0xfffffa,0xfff0cc,0xffc867,0xd78a37,0x964f24]:[0xf7ffff,0xc0ffff,0x45e6ff,0x286bdf,0x256bdf], masks=[1,1,.92,.57,0];
  for(const axis of [U,V])for(const side of [-1,1]){
    const p=(o:Point,r:number):Point=>[o[0]+axis[0]*r*width*side,o[1]+axis[1]*r*width*side,o[2]+axis[2]*r*width*side];
    for(let i=0;i<bands.length-1;i++){
      quad(m,p(a,bands[i]),p(b,bands[i]),p(b,bands[i+1]),p(a,bands[i+1]),colors[i],colors[i+1],alpha*masks[i],alpha*masks[i],alpha*masks[i+1],alpha*masks[i+1]);
    }
  }
}
// Subdivide long rune segments along the surface so they don't vanish
// inside a ridge or bridge over a dip between their endpoints.
function surfaceEdge(m:Mesh,e:WindEvent,a:Point,b:Point,h:number,width:number,alpha:number,col:number){
  const n=Math.max(1,Math.min(16,Math.ceil(Math.hypot(a[0]-b[0],a[2]-b[2])/.55)));
  const P=(u:number):Point=>{const x=a[0]+(b[0]-a[0])*u,z=a[2]+(b[2]-a[2])*u;return [x,effectGroundY(e,x,z,h),z];};
  for(let i=0;i<n;i++)edgeLine(m,P(i/n),P((i+1)/n),width,alpha,col);
}
function impactRays(m:Mesh,e:WindEvent,t:number){
  const age=t-e.time,u=clamp(age/.18);
  if(age<0||u>=1)return;
  const fade=smooth(u/.12)*Math.pow(1-u,1.3);
  for(let i=0;i<4;i++){
    const a=i*2.399+noise(e.id*23+i)*.3;
    const dir:Point=[Math.sin(a),.25+.45*noise(e.id+i*19),Math.cos(a)];
    const d=.12+.40*u;
    const p:Point=[e.x+dir[0]*d,e.y+.65+dir[1]*d,e.z+dir[2]*d];
    diamond(m,p,dir,.105*(1-u*.5),fade*.98,0xd4fff1);
  }
}
function diamond(m:Mesh,p:Point,axis:Point,size:number,alpha:number,col:number){
  const len=Math.hypot(...axis)||1;
  const v:Point=axis.map(x=>x/len*size*2.7) as Point;
  const h:Point=[-v[2]*.36,0,v[0]*.36];
  const k:Point=[0,size*.50,0];
  const tip:Point=[p[0]+v[0],p[1]+v[1],p[2]+v[2]],tail:Point=[p[0]-v[0],p[1]-v[1],p[2]-v[2]];
  const ring:Point[]=[[p[0]+h[0],p[1],p[2]+h[2]],[p[0],p[1]+k[1],p[2]],[p[0]-h[0],p[1],p[2]-h[2]],[p[0],p[1]-k[1],p[2]]];
  for(let j=0;j<4;j++){
    const a=ring[j],b=ring[(j+1)%4];
    m.vertex(a,col,alpha);m.vertex(b,0x8bf6ea,alpha*.8);m.vertex(tip,0xf9ffe6,alpha*.12);
    m.vertex(b,col,alpha*.8);m.vertex(a,0x62cde0,alpha);m.vertex(tail,0x3aa0c2,0);
  }
}
function eventParticles(m:Mesh,e:WindEvent,t:number){
  const age=t-e.time,u=clamp(age/effectLifetime(e));
  if(age<0||u>=1||e.kind==='ultimate'||e.kind==='hit'||e.kind==='shadow'||e.kind==='skill'||e.kind==='recall'||e.kind==='heavy'||e.kind==='plungecharge'||e.kind==='perfectdodge'||e.kind==='counter')return;
  if(e.kind==='burst'||e.kind==='slash'||e.kind==='plunge'||e.kind==='recallburst')return; // Structured cuts already have an independent light trail.
  const count=e.kind==='dash'?24:e.combo>=3?56:42;
  const radius=e.kind==='dash'?3.2:e.combo===3?4.8:3.0;
  for(let i=0;i<count;i++){
    const seed=e.id*1009+i*17;
    const delay=noise(seed)*.11,a0=age-delay;
    if(a0<=0)continue;
    const life=effectLifetime(e)*(.58+.42*noise(seed+1)),v=clamp(a0/life);
    if(v>=1)continue;
    const theta=e.kind==='dash'? e.angle+Math.PI+(noise(seed+2)-.5)*.8:noise(seed+2)*TAU;
    const velocity=radius*(.44+.56*noise(seed+3));
    const travel=velocity*(1-Math.pow(1-v,1.9));
    const curl=.22*Math.sin(v*TAU+noise(seed+4)*TAU);
    const py=e.y+.90+Math.sin(Math.PI*v)*1.15*(.2+.8*noise(seed+5)) + curl;
    const px=e.x+Math.sin(theta)*travel+Math.cos(theta)*curl,pz=e.z+Math.cos(theta)*travel-Math.sin(theta)*curl;
    const dir:Point=[Math.sin(theta),.15+.6*noise(seed+6),Math.cos(theta)];
    const alpha=smooth(v/.08)*Math.pow(1-v,.95)*(.48+.48*noise(seed+7));
    diamond(m,[px,py,pz],dir,(.052+.067*noise(seed+8))*(1-.5*v),alpha,mix(0x406aff,0xe3f6ff,noise(seed+9)));
  }
}


// The opening gesture is a cast preparation, not a hit or a second form.
// Three delicate gold squares appear in the palm's actual world position
// and rotate within a fixed, slightly inclined plane. They then dissolve
// while the storm emitter takes over.
export function openingSigil(m:Mesh,age:number,origin:Point,face:number){
  if(age<.10||age>=.52)return;
  const open=smooth((age-.10)/.16),out=1-smooth((age-.35)/.17),f=open*out;
  if(f<.005)return;
  const a=face+.20,R:Point=[Math.cos(a),0,-Math.sin(a)],F:Point=[Math.sin(a),0,Math.cos(a)];
  const lift=.08*(1-out),r=.38*(.48+.52*open)*(.62+.38*out);
  const P=(u:number,v:number,depth=0):Point=>[origin[0]+R[0]*u+F[0]*(depth+v*.12),origin[1]+v+lift,origin[2]+R[2]*u+F[2]*(depth+v*.12)];
  const flash=.66+.34*Math.exp(-((age-.39)**2)/.022);
  for(let k=0;k<3;k++){
    const angle=Math.PI*.25+k*Math.PI*.23+(k%2?-.72:1.04)*age,rr=r*(1-k*.19);
    const pt=(i:number)=>P(Math.cos(angle+i*TAU/4)*rr,Math.sin(angle+i*TAU/4)*rr,(k-1)*.025);
    for(let i=0;i<4;i++)cyanFilament(m,pt(i),pt(i+1),.012*(1-k*.13),f*flash*(1-k*.10),true);
  }
  const cr=.16*(.82+.18*Math.sin(age*12)),C=P(0,0,.03);
  for(let i=0;i<4;i++){
    const a=age*1.25+i*TAU/4,b=a+TAU/4;
    m.vertex(C,0xbce9ff,f*.85);m.vertex(P(Math.cos(a)*cr,Math.sin(a)*cr,.03),0x4666ff,f*.24);m.vertex(P(Math.cos(b)*cr,Math.sin(b)*cr,.03),0x58a8ff,f*.24);
  }
  cyanFilament(m,P(-.17,0,.04),P(.17,0,.04),.010,f*.85);
  cyanFilament(m,P(0,-.17,.04),P(0,.17,.04),.010,f*.85);
  for(let k=0;k<4;k++){
    const theta=k*TAU/4+age*.90,rr=r*(1.12+.12*Math.sin(age*11+k)),q=P(Math.cos(theta)*rr,Math.sin(theta)*rr,.01);
    const w=.026+.014*flash;
    cyanFilament(m,[q[0],q[1]-w,q[2]],[q[0],q[1]+w,q[2]],.006,f*flash,true);
  }
}
// A second reference move: a target-locked geometric seal, a summoned
// sword shadow, and an independent blue/purple impact. All of these remain
// in the arena rather than attached to the hero's model.
function sigil(m:Mesh,e:WindEvent,t:number){
  const age=t-e.time,u=clamp(age/1.25);if(age<0||u>=1)return;
  const fade=smooth(age/.10)*(1-smooth((u-.62)/.38));
  const r=2.65*(.44+.56*smooth(age/.34)),F:Point=[Math.sin(e.angle),0,Math.cos(e.angle)],R:Point=[Math.cos(e.angle),0,-Math.sin(e.angle)];
  const P=(theta:number,h:number,radius:number):Point=>{const x=e.x+(R[0]*Math.cos(theta)+F[0]*Math.sin(theta))*radius,z=e.z+(R[2]*Math.cos(theta)+F[2]*Math.sin(theta))*radius;return [x,effectGroundY(e,x,z,h),z];};
  for(let k=0;k<3;k++){
    const a=age*(k%2?-.9:.9)+k*Math.PI/4,h=.07+k*.75*smooth(age/.44),scale=r*(1-k*.19);
    for(let i=0;i<4;i++){const A=P(a+i*TAU/4,h,scale),B=P(a+(i+1)*TAU/4,h,scale);surfaceEdge(m,e,A,B,h,.078,fade*(1-.18*k),k===1?0x9b75ff:0x358fff);}
  }
  // An incomplete halo gathers into a single target-centered sword seal,
  // rather than copying the normal attack's cage.
  for(let k=0;k<4;k++){
    const start=k*TAU/4+age*.9,span=.97+.42*smooth(age/.42),rr=r*(1.12+.10*k);
    for(let i=0;i<21;i++){
      const a=i/21,b=(i+1)/21,mask=fade*Math.sin(Math.PI*(a+b)*.5);
      edgeLine(m,P(start+a*span,.09,rr),P(start+b*span,.09,rr),.055,mask*.86,0x775eff);
    }
    const a=start+span*.5,h=1.6+1.9*smooth(age/.46);
    diamond(m,P(a,h,rr*.74),[0,1,.05],.23,fade*.9,0xa07eff);
    edgeLine(m,P(a,.13,rr),P(a,h,rr*.74),.045,fade*.72,0x645aff);
  }
}
// A few solid fragments get caught in the gathering pressure, hang for
// the last beat, then fly out with the real release. They stay near the
// captured target; opaque facets have depth and a restrained violet vein.
export function sealFragmentPose(e:WindEvent,age:number,index:number){
  const seed=e.id*137+index*47;
  const local=age-(.085+.13*noise(seed+1));
  const climb=smooth(local/.34);
  const scatter=smooth((age-.63)/.52);
  const size=smooth(local/.10)*(1-smooth((age-.99)/.26));
  const theta=index*TAU/10+.57*(noise(seed+2)-.5)+.37*climb+scatter*(.7+noise(seed+3)*.65);
  const rad=1.85+1.80*noise(seed+4)+scatter*(.55+1.43*noise(seed+5));
  const h=.14+climb*(1.12+2.35*noise(seed+6))+.72*scatter-2.05*scatter*scatter;
  const x=e.x+rad*Math.sin(theta),z=e.z+rad*Math.cos(theta);
  const floor=effectGroundY(e,x,z,0);
  const r=(.11+.17*noise(seed+7))*(index%3===0?1.14:.80)*size;
  return {seed,point:[x,floor+Math.max(.18,h)+r,z] as Point,r,
    length:r*(1.36+.84*noise(seed+8)),phase:Math.max(0,local)*(.84+.44*noise(seed+9)),
    azimuth:theta+.35,lean:.34+noise(seed+10)*1.03,light:(.27+.38*climb)*(1-.72*scatter)*size};
}
export function sealFragments(solid:Mesh,m:Mesh,e:WindEvent,age:number){
  if(age<0||age>=1.25)return;
  for(let i=0;i<10;i++){
    const p=sealFragmentPose(e,age,i);
    if(p.r<.008)continue;
    splinter(solid,m,p.point,p.seed,p.phase,p.r,p.length,p.azimuth,p.lean,p.light,0x927eff);
  }
}
// Actual fourth-strike contact dislodges a few opaque, darker pieces.
// Unlike the magical floating seals these follow short ballistic arcs,
// keep their world anchor, and shrink as they settle on the local floor.
export function prismFragmentPose(e:WindEvent,age:number,index:number){
  const seed=e.id*173+index*79;
  const local=age-(.14+.09*noise(seed+1));
  const life=.79+.23*noise(seed+2),u=clamp(local/life);
  const scale=smooth(local/.085)*(1-smooth((u-.71)/.29));
  const a=e.angle+index*TAU/10+.38*(noise(seed+3)-.5)+.19*u;
  const rad=1.88+1.32*noise(seed+4)+(1.1+2.32*noise(seed+5))*(1-(1-u)**1.5);
  const lift=4*u*(1-u)*(.68+2.01*noise(seed+6));
  const x=e.x+Math.sin(a)*rad,z=e.z+Math.cos(a)*rad;
  const r=(.16+.25*noise(seed+7))*(index%3===0?1.13:.77)*scale;
  const length=r*(1.15+.66*noise(seed+8));
  const floor=effectGroundY(e,x,z,0);
  return {seed,point:[x,floor+lift+r+length*.60,z] as Point,r,length,
    turn:a+.27,lean:.37+.87*noise(seed+9),phase:u};
}
export function prismFragments(solid:Mesh,m:Mesh,e:WindEvent,age:number){
  if(e.kind!=='slash'||e.combo!==4||age<0||age>=1.26)return;
  for(let i=0;i<10;i++){
    const p=prismFragmentPose(e,age,i);
    if(p.r<.008)continue;
    splinter(solid,m,p.point,p.seed,p.phase,p.r,p.length,p.turn,p.lean,.045,0x6292ca,[0x151524,0x383242,0x6a6779]);
  }
}
// Target-bound square field from the brief descending-sword impact.
 // It is not the normal prism's enclosing volume; a thin footprint unfolds
 // then sends light up a few edge fragments and clears, leaving the echo.
export function sealFieldBeat(age:number){
  if(age<0||age>=.68)return {radius:0,edge:0,shards:0,rise:0};
  const radius=2.82+2.56*smooth(age/.17);
  const edge=smooth(age/.041)*(1-smooth((age-.19)/.44));
  const shards=smooth((age-.018)/.075)*(1-smooth((age-.21)/.25));
  const rise=smooth((age-.025)/.19);
  return {radius,edge,shards,rise};
}
// A short rising wind-discharge has a continuous travelling head. Its
// bends stay stable from frame to frame (no random lightning resets).
export function sealForkBeat(age:number,k:number){
  const a=age-.015-.016*k;
  const head=smooth(a/.10),tail=smooth((a-.16)/.23);
  return {head,tail,power:smooth(a/.036)*(1-smooth((a-.17)/.23)),drift:Math.max(0,a)};
}
// A short crest of curled air unfolds from each already-existing corner
// discharge. These are transient wind ornaments, not extra summon swords:
// they stay at the field corners and disappear with the impact.
export function sealCrestBeat(age:number,k:number){
  const a=age-.073-.016*k;
  const open=smooth(a/.115),spread=.30+.70*open;
  const power=smooth(a/.065)*(1-smooth((a-.16)/.23));
  const lift=.12+.34*smooth(a/.28);
  return {open,spread,power,lift};
}
export function sealWindCrests(m:Mesh,e:WindEvent,age:number){
  if(e.kind!=='skillburst'||age<0||age>=.52)return;
  const field=sealFieldBeat(age),F:Point=[Math.sin(e.angle),0,Math.cos(e.angle)],R:Point=[Math.cos(e.angle),0,-Math.sin(e.angle)];
  for(let k=0;k<4;k++){
    const b=sealCrestBeat(age,k);if(b.power<.004)continue;
    const a=Math.PI*.25+k*TAU/4,rad=field.radius*.94;
    const N:Point=[R[0]*Math.cos(a)+F[0]*Math.sin(a),0,R[2]*Math.cos(a)+F[2]*Math.sin(a)];
    const T:Point=[-N[2],0,N[0]];
    const ox=e.x+N[0]*rad,oz=e.z+N[2]*rad,base=2.10+1.45*field.rise+b.lift;
    // Two asymmetric, twisted ribbons unfurl from a single slender root.
    // The bright outer lobe turns inward as it rises; transparent tips
    // roll off the crest instead of terminating as flat opaque polygons.
    for(const side of [-1,1]){
      const scale=(side===1?1.0:.78)*(.92+.12*Math.sin(k*2.7));
      const length=(1.74+.42*scale)*b.spread,up=(.78+.22*scale)*b.spread;
      const path=(q:number,w:number):Point=>{
        const tip=smooth((q-.68)/.32),x=side*length*(q+.36*Math.sin(Math.PI*q)-.45*tip);
        const h=base+up*(.44*q+.79*Math.sin(Math.PI*q*.93))-.18*tip;
        const curl=.33*Math.sin(q*Math.PI*1.25)+.38*tip;
        const twist=side*(.35+q*1.8);
        return [ox+T[0]*(x+w*.21)+N[0]*(curl+w*Math.sin(twist)),
          effectGroundY(e,ox,oz,h+w*Math.cos(twist)),
          oz+T[2]*(x+w*.21)+N[2]*(curl+w*Math.sin(twist))];
      };
      const width=(q:number)=>(.07+.45*Math.sin(Math.PI*q)**.67)*b.spread*(.68+.32*smooth(q/.60));
      const mask=(q:number)=>b.power*(.35+.65*Math.sin(Math.PI*q)**.48)*(1-.78*smooth((q-.85)/.15));
      for(let j=0;j<20;j++){
        const u=j/20,v=(j+1)/20,wu=width(u),wv=width(v),fu=mask(u),fv=mask(v);
        const A=path(u,-wu),B=path(v,-wv),C=path(u,0),D=path(v,0),E=path(u,wu),G=path(v,wv);
        quad(m,A,B,D,C,0x7763dc,0xc0adff,fu*.16,fv*.16,fv*.95,fu*.95);
        quad(m,C,D,G,E,0xb7a6ff,0x6a8ee9,fu*.95,fv*.95,fv*.12,fu*.12);
        ray(m,E,G,.018,.018,fu*.68,fv*.68,0x9a8dff,0xefecff,2.7);
      }
    }
  }
}
// The four low forks carry a brief faceted spine up to the curling air
// crests. Two open pressure windows unfold from each rib; the voids are
// actual missing geometry, not painted dark rectangles over the world.
export function sealSpineBeat(age:number,k:number){
  const a=age-.030-.014*k;
  const head=smooth(a/.10),tail=smooth((a-.26)/.23);
  const power=smooth(a/.045)*(1-smooth((a-.24)/.28));
  return {head,tail,power,open:smooth((a-.055)/.13)};
}
export function sealSpines(m:Mesh,e:WindEvent,age:number){
  if(e.kind!=='skillburst'||age<0||age>=.60)return;
  const field=sealFieldBeat(age),F:Point=[Math.sin(e.angle),0,Math.cos(e.angle)],R:Point=[Math.cos(e.angle),0,-Math.sin(e.angle)];
  for(let k=0;k<4;k++){
    const b=sealSpineBeat(age,k);if(b.power<.004)continue;
    const a=Math.PI*.25+k*TAU/4,rad=field.radius,N:Point=[R[0]*Math.cos(a)+F[0]*Math.sin(a),0,R[2]*Math.cos(a)+F[2]*Math.sin(a)];
    const T:Point=[-N[2],0,N[0]],base=2.10+1.45*field.rise+sealCrestBeat(age,k).lift;
    const handed=k%2?-1:1;
    const point=(q:number,w:number,depth=0):Point=>{
      const shift=handed*.22*Math.sin(q*TAU)*Math.sin(q*Math.PI),r=rad*(1-.06*q)+depth;
      const roll=.45*Math.sin(q*Math.PI)+handed*.28;
      const x=e.x+N[0]*(r+w*Math.sin(roll))+T[0]*(shift+w*Math.cos(roll));
      const z=e.z+N[2]*(r+w*Math.sin(roll))+T[2]*(shift+w*Math.cos(roll));
      return [x,effectGroundY(e,x,z,.22+(base-.22)*q),z];
    };
    const alpha=(q:number)=>b.power*smooth((b.head-q+.11)/.17)*smooth((q-b.tail+.12)/.20);
    // Three slender tapering links between the two transparent windows.
    for(const [lo,hi] of [[0,.19],[.48,.57],[.77,1]]){
      for(let j=0;j<5;j++){
        const u=lo+(hi-lo)*j/5,v=lo+(hi-lo)*(j+1)/5,fu=alpha(u),fv=alpha(v);
        const w=(q:number)=>(.027+.095*Math.sin(Math.PI*q)**.62)*(.57+.43*b.open);
        const A=point(u,-w(u)),B=point(v,-w(v)),C=point(v,w(v)),D=point(u,w(u));
        quad(m,A,B,C,D,0x8976e7,0xb7dcff,fu*.70,fv*.70,fv*.57,fu*.57);
        ray(m,A,B,.019,.016,fu*.89,fv*.89,0x7d92ff,0xe9f7ff,3.2);
        ray(m,D,C,.016,.014,fu*.77,fv*.77,0x8a79ff,0xdbe5ff,2.7);
      }
    }
    for(const [lo,hi,width] of [[.19,.48,.35],[.57,.77,.24]]){
      const mid=(lo+hi)*.5,w=width*(.36+.64*b.open);
      const cross=handed*.045;
      const outer:readonly [number,number][]=[[lo,0],[mid+cross,w],[hi,0],[mid-cross,-w]];
      // A real cut-out bevel. A narrow edge catches the light while the
      // broad surrounding plane stays violet, allowing the world through.
      const inner=outer.map(([q,s])=>[mid+(q-mid)*.51,s*.49] as [number,number]);
      for(let j=0;j<4;j++){
        const n=(j+1)%4,[u,x]=outer[j],[v,y]=outer[n],[iu,ix]=inner[j],[iv,iy]=inner[n];
        const fu=alpha(u),fv=alpha(v),fiu=alpha(iu),fiv=alpha(iv);
        const A=point(u,x),B=point(v,y),C=point(iv,iy),D=point(iu,ix);
        quad(m,A,B,C,D,0x8b83f8,0x5742be,fu*.80,fv*.80,fiv*.55,fiu*.55);
        ray(m,A,B,.023,.023,fu*.94,fv*.94,0x8d9dff,0xe6faff,3.6);
        ray(m,D,C,.012,.012,fiu*.71,fiv*.71,0x9ec2ff,0xe0f3ff,2.8);
        const AA=point(u,x,-.075),BB=point(v,y,-.075);
        quad(m,A,B,BB,AA,0xb2c6ff,0x6e5bbd,fu*.62,fv*.62,fv*.30,fu*.30);
      }
    }
  }
}
// A short, translucent violet pressure surface rises in visibility behind
// the existing square border. A broad square wave moves outward through
// the actual terrain, leaving the central summoned blade and character
// readable. It is not a second hit and has no separate particle event.
export function sealFloorPulse(age:number){
  const front=smooth((age-.025)/.23);
  const power=smooth((age-.025)/.075)*(1-smooth((age-.22)/.36));
  return {front,power,width:.19+.09*front};
}
export function sealFloorSurface(m:Mesh,e:WindEvent,age:number){
  const q=sealFloorPulse(age),b=sealFieldBeat(age);
  if(e.kind!=='skillburst'||q.power<.003||b.radius<=0)return;
  // Avoid a floating filled plane across empty air on small platforms.
  const centerY=height(e.x,e.z);
  if(Math.abs(e.y-centerY)>.8)return;
  const F:Point=[Math.sin(e.angle),0,Math.cos(e.angle)],R:Point=[Math.cos(e.angle),0,-Math.sin(e.angle)],r=b.radius*.707;
  const n=10;
  const emit=(i:number,j:number)=>{
    const u=i/n*2-1,v=j/n*2-1,d=Math.max(Math.abs(u),Math.abs(v));
    const x=e.x+(R[0]*u+F[0]*v)*r,z=e.z+(R[2]*u+F[2]*v)*r;
    const phase=Math.exp(-(((d-q.front)/q.width)**2));
    const fade=smooth((d-.08)/.24)*(1-.32*smooth((d-.89)/.11));
    const light=q.power*fade*(.085+.30*phase);
    m.vertex([x,effectGroundY(e,x,z,0)+.16,z],mix(0x3423b5,0x9284fc,phase*.85),light);
  };
  for(let i=0;i<n;i++)for(let j=0;j<n;j++){
    emit(i,j);emit(i+1,j);emit(i+1,j+1);emit(i+1,j+1);emit(i,j+1);emit(i,j);
  }
}
export function sealGroundField(m:Mesh,e:WindEvent,age:number){
  const b=sealFieldBeat(age);if(b.edge<.004)return;
  const F:Point=[Math.sin(e.angle),0,Math.cos(e.angle)],R:Point=[Math.cos(e.angle),0,-Math.sin(e.angle)];
  const P=(u:number,v:number,h:number):Point=>{
    const x=e.x+R[0]*u+F[0]*v,z=e.z+R[2]*u+F[2]*v;
    return [x,effectGroundY(e,x,z,h),z];
  };
  const corners:readonly [number,number][]=[[1,1],[-1,1],[-1,-1],[1,-1]];
  const r=b.radius*.707;
  for(let k=0;k<4;k++){
    const a=corners[k],c=corners[(k+1)%4];
    const edge=(u:number,scale:number,h:number)=>P((a[0]+(c[0]-a[0])*u)*r*scale,(a[1]+(c[1]-a[1])*u)*r*scale,h);
    // Primary thin outlines conform to the real terrain, with a second
    // inset tracing line and a short luminous strip rather than solid fill.
    for(let i=0;i<14;i++){
      const u=i/14,v=(i+1)/14;
      const A=edge(u,1,.10),B=edge(v,1,.10);
      ray(m,A,B,.044,.044,b.edge,b.edge,0x5373ff,0xe6fcff,4.2);
      ray(m,edge(u,.915,.09),edge(v,.915,.09),.017,.017,b.edge*.57,b.edge*.57,0x9375ff,0xd1e8ff,3);
      quad(m,A,B,edge(v,.87,.10),edge(u,.87,.10),0x6ab7ff,0x5844dd,b.edge*.42,b.edge*.42,0,0);
      // Broken, low translucent faces leave the target visible. A slightly
      // staggered profile follows the corners and quickly falls away.
      const crest=(q:number)=>Math.pow(Math.abs(2*q-1),2.6);
      const hA=.14+(1.75+.42*Math.sin(k*2.7))*b.rise*crest(u);
      const hB=.14+(1.75+.42*Math.sin(k*2.7))*b.rise*crest(v);
      const opacity=b.shards*.43*(.18+.82*(crest(u)+crest(v))*.5);
      if(opacity>.004){
        quad(m,A,B,edge(v,1,hB),edge(u,1,hA),0x5050e8,0x7ab8ff,opacity,opacity,0,0);
      }
    }
    const Q=edge(0,1,.12),top=edge(0,1,1.05+2.75*b.rise);
    ray(m,Q,top,.045,.004,b.shards*.26,0,0x7566ff,0xe4f9ff,3.8);
    const fork=sealForkBeat(age,k),strength=fork.power*b.shards;
    if(strength>.004&&fork.head>fork.tail){
      const bend=(q:number)=>Math.sin(Math.PI*q)*(.12*Math.sin(q*19+k*2.7+fork.drift*6)+.047*Math.sin(q*39+k));
      const path=(q:number)=>edge(.055*q+bend(q),1-.06*q, .12+(1.05+2.75*b.rise)*q);
      for(let j=0;j<7;j++){
        const u=fork.tail+(fork.head-fork.tail)*j/7,v=fork.tail+(fork.head-fork.tail)*(j+1)/7;
        const mask=(q:number)=>strength*(.37+.63*Math.sin(Math.PI*q/2))*(1-.55*q);
        ray(m,path(u),path(v),.026*(1-.72*u),.026*(1-.72*v),mask(u),mask(v),0x6a83ff,0xf1edff,3.1);
      }
      // A tiny secondary branch splits from the established main rib.
      const join=.49,tip=.85;
      if(fork.head>join&&fork.tail<tip){
        const end=Math.min(tip,fork.head),start=Math.max(join,fork.tail);
        const branch=(q:number)=>edge(.055*q+bend(q)+.37*(q-join),1-.06*q-.19*(q-join),.12+(1.05+2.75*b.rise)*q);
        for(let j=0;j<4;j++){
          const u=start+(end-start)*j/4,v=start+(end-start)*(j+1)/4;
          ray(m,branch(u),branch(v),.014*(1-u),.014*(1-v),strength*.64*(1-u),strength*.52*(1-v),0x8a75ef,0xe7f4ff,2.9);
        }
      }
    }
  }
}
// Four short descending pressure lances converge on the growing square's
// own corners. Their heads travel down before the existing rising forks
// take over: one coherent, world-anchored discharge, not four new summons.
export function sealDescentBeat(age:number,k:number){
  const a=age-.005-.012*k;
  const travel=smooth(a/.155);
  const power=smooth(a/.031)*(1-smooth((a-.132)/.155));
  return {travel,power,head:.22+6.70*(1-travel),length:1.55+2.55*Math.sin(travel*Math.PI*.85)};
}
export function sealDescendingLances(m:Mesh,e:WindEvent,age:number){
  if(e.kind!=='skillburst'||age<0||age>=.34)return;
  const field=sealFieldBeat(age),F:Point=[Math.sin(e.angle),0,Math.cos(e.angle)],R:Point=[Math.cos(e.angle),0,-Math.sin(e.angle)];
  for(let k=0;k<4;k++){
    const b=sealDescentBeat(age,k);if(b.power<.004)continue;
    const a=Math.PI*.25+k*TAU/4;
    const N:Point=[R[0]*Math.cos(a)+F[0]*Math.sin(a),0,R[2]*Math.cos(a)+F[2]*Math.sin(a)];
    const T:Point=[-N[2],0,N[0]],r=field.radius;
    const path=(q:number,w:number):Point=>{
      const h=b.head+b.length*q,lean=(1-b.travel)*.74+.92*q;
      const nx=r+lean,off=w+.13*Math.sin(Math.PI*q)*(k%2?1:-1);
      const x=e.x+N[0]*nx+T[0]*off,z=e.z+N[2]*nx+T[2]*off;
      return [x,effectGroundY(e,x,z,h),z];
    };
    // Tapered cross-section rather than an opaque column. Brightness
    // is concentrated just above the descending tip; the tail dissolves.
    for(let i=0;i<8;i++){
      const u=i/8,v=(i+1)/8;
      const w=(q:number)=>(.035+.31*Math.sin(Math.PI*q)**.77)*(1-.32*b.travel);
      const alpha=(q:number)=>b.power*(.95-.68*q)*smooth((q+.045)/.11)*(1-smooth((q-.73)/.27));
      const fa=alpha(u),fb=alpha(v),A=path(u,0),B=path(v,0),wu=w(u),wv=w(v);
      quad(m,path(u,-wu),path(v,-wv),B,A,0x6450d8,0xd4eaff,0,0,fb*.91,fa*.91);
      quad(m,A,B,path(v,wv),path(u,wu),0xe2f3ff,0x7d8af1,fa*.91,fb*.91,0,0);
      ray(m,A,B,.025,.025,fa,fb,0x8d80ff,0xf5f2ff,4.0);
    }
  }
}
function sealRelease(m:Mesh,e:WindEvent,t:number){
  const age=t-e.time,u=clamp(age/1.5);if(age<0||u>=1)return;
  const f=smooth(age/.038)*Math.pow(1-u,1.05),R:Point=[Math.cos(e.angle),0,-Math.sin(e.angle)],F:Point=[Math.sin(e.angle),0,Math.cos(e.angle)];
  const P=(r:number,a:number,h:number):Point=>{const x=e.x+(R[0]*Math.cos(a)+F[0]*Math.sin(a))*r,z=e.z+(R[2]*Math.cos(a)+F[2]*Math.sin(a))*r;return [x,effectGroundY(e,x,z,h),z];};
  const push=smooth(age/.32),rad=1.10+5.0*push;
  // Four enormous curved petals travel away from the target on the floor,
  // leaving the summon itself legible at the center.
  for(let k=0;k<4;k++){
    const theta=k*TAU/4+Math.PI*.25+age*.20;
    const A=(q:number,w:number):Point=>{
      const arc=(q-.5)*1.46,rr=rad*(.47+.53*Math.cos(arc))+w;
      return P(rr,theta+arc,.12+(.10+.58*Math.sin(Math.PI*q))*(1-smooth(age/.70)));
    };
    for(let i=0;i<48;i++){
      const a=i/48,b=(i+1)/48,fa=f*Math.pow(Math.sin(Math.PI*a),.66),fb=f*Math.pow(Math.sin(Math.PI*b),.66);
      quad(m,A(a,-.42),A(b,-.42),A(b,0),A(a,0),0x4337c6,0xc0e1ff,0,0,fb*.91,fa*.91);
      quad(m,A(a,0),A(b,0),A(b,.52),A(a,.52),0x9e8aff,0x4168dd,fa*.81,fb*.81,0,0);
      if(fa+fb>.05)edgeLine(m,A(a,0),A(b,0),.067,Math.min(fa,fb),0xa48aff);
    }
  }
  // Momentary vertical spear, with four separated streams and a star crest.
  const strike=(1-smooth((age-.12)/.45))*smooth(age/.035),h=10.4*strike;
  const core=P(0,0,.18),crest=P(0,0,h);
  ray(m,core,crest,.16,.006,strike,0,0x8665ff,0xfffaff,5);
  starFlare(m,P(0,0,.8),R,1.75,strike,0xbe9dff,0xffffff,1.14);
  for(let k=0;k<4;k++){
    const a=k*TAU/4+age*.48;
    edgeLine(m,P(.17,a,.12),P(.32,a+.08,h),.10,strike*.92,0x8c79ff);
    edgeLine(m,P(.52,a,.16),P(.92,a+.2,h*.67),.038,strike*.75,0x5ca7ff);
  }
  sealDescendingLances(m,e,age);
  sealFloorSurface(m,e,age);
  sealGroundField(m,e,age);
  sealSpines(m,e,age);
  sealWindCrests(m,e,age);
  for(let i=0;i<30;i++){
    const seed=e.id*133+i*31,a=noise(seed)*TAU,travel=(.4+5.2*noise(seed+1))*push;
    const h=.14+Math.sin(Math.PI*u)*(1.0+2.7*noise(seed+2));
    diamond(m,P(travel,a,h),[Math.cos(a),.3,Math.sin(a)],.09+noise(seed+3)*.10,f*.87,i%3===0?0xc2adff:0x74b5ff);
  }
}
export function heavyReleaseBeat(age:number){
  const u=clamp(age/1.05);
  const front=7.8*(1-Math.pow(1-clamp(age/.29),3));
  const tail=front*.78*smooth((age-.12)/.51);
  const fade=smooth(age/.027)*(1-smooth((age-.22)/.83));
  return {u,front,tail,fade};
}
// The two visible charged blades share the committed hit, but trail
// through space with short, independently timed travelling fronts.
// A compressed leading lip peels away from the translucent pressure face.
export function chargedArcBeat(age:number,k:number){
  const local=age-(k===1?.052:0);
  const a=heavyReleaseBeat(Math.max(0,local));
  const deadline=1-smooth((age-.84)/.21);
  return {...a,fade:local>0?a.fade*deadline:0,local};
}
export function chargedArcProfile(q:number,age:number,k:number){
  const u=clamp(q),life=clamp(age/.75);
  const envelope=Math.sin(Math.PI*u)**.74;
  const tip=(k===0?.34:.67)+(k===0?.23:-.23)*smooth(age/.24);
  const crest=Math.exp(-(((u-tip)/.25)**2));
  return {width:envelope*(.49+.69*crest)*(1-.52*life),bevel:.018+.028*crest,light:.72+.28*crest,
    twist:(k===0?.32:-.32)*Math.sin((u-.5)*Math.PI*1.35)*(1-life)};
}
// A low, independent pressure wake curls around the point of the
// actual charged impact. It expands behind the two directional blades;
// the two curved tails peel away instead of forming a static ring.
export function chargedWakeBeat(age:number,k:number){
  const u=clamp((age-.035-k*.055)/.62);
  const a=age-.035-k*.055,fade=a<0?0:smooth(a/.085)*(1-smooth((a-.16)/.46));
  return {r:.90+(3.50-k*.48)*(1-Math.pow(1-u,2.4)),
    fade:fade*(1-.28*k),turn:k*2.86+1.50*(1-Math.pow(1-u,2)),
    span:Math.PI*(.66+.85*smooth(u/.45))*(1-.32*smooth((u-.50)/.50)),
    width:(.45+1.23*smooth(u/.30))*(1-.50*u),curl:smooth(u/.20)*(1-smooth((u-.61)/.39)),u};
}
export function chargedWake(m:Mesh,e:WindEvent,t:number){
  const age=t-e.time;
  if(age<0||age>=.72)return;
  const F:Point=[Math.sin(e.angle),0,Math.cos(e.angle)],R:Point=[Math.cos(e.angle),0,-Math.sin(e.angle)];
  for(let k=0;k<2;k++){
    const {r,fade,turn,span,width,curl,u}=chargedWakeBeat(age,k);
    if(fade<.003)continue;
    // The charged strike opens a broad, rolled air sheath. Keep the
    // old counter wake intact; the heavy strike uses the same two
    // independent lifetime curves but a more continuous folded surface.
    if(e.kind==='heavystrike'){
      const point=(q:number,v:number):Point=>{
        const a=turn+q*span;
        const taper=Math.sin(Math.PI*q)**.62;
        const ribbon=width*taper;
        const roll=curl*(.50+.50*taper);
        const rad=r+ribbon*(.64*Math.sin(v*Math.PI*.85)-.30*v*v);
        const d=1.36+Math.cos(a)*rad*.94,x=Math.sin(a)*rad;
        const wx=e.x+F[0]*d+R[0]*x,wz=e.z+F[2]*d+R[2]*x;
        const h=.55+k*.24+.24*Math.sin(a+.38)+.20*q+.26*u+
          ribbon*(.19*v+roll*(.64*v+.76*v*v)*(.64+.36*Math.sin(a+.75)));
        return [wx,effectGroundY(e,wx,wz,0)+Math.max(.15,h),wz];
      };
      const alpha=(q:number)=>fade*Math.sin(Math.PI*q)**.76*(.78+.22*q);
      for(let i=0;i<30;i++){
        const a=i/30,b=(i+1)/30,fa=alpha(a),fb=alpha(b);
        const A=point(a,-.88),B=point(b,-.88),C=point(a,-.08),D=point(b,-.08);
        const E=point(a,.79),G=point(b,.79),J=point(a,1),K=point(b,1);
        quad(m,A,B,D,C,0x4535a8,0x6588de,0,0,fb*.21,fa*.21);
        quad(m,C,D,G,E,0x6552bf,0x7bbaff,fa*.21,fb*.21,fb*.50,fa*.50);
        quad(m,E,G,K,J,0x9beaff,0x7664ce,fa*.50,fb*.50,0,0);
        ray(m,E,G,.043,.039,fa*.99,fb*.99,0x5ca7ff,0xe8fcff,3.3);
        ray(m,C,D,.020,.020,fa*.36,fb*.36,0x5377dc,0xc0eaff,2.7);
      }
      continue;
    }
    const P=(q:number,w:number):Point=>{
      const a=turn+q*span,rad=r+w;
      const d=1.36+Math.cos(a)*rad*.90,x=Math.sin(a)*rad;
      const wx=e.x+F[0]*d+R[0]*x,wz=e.z+F[2]*d+R[2]*x;
      // A concave sheet, lower along the cutting spine, curling upwards
      // at its outer lip. Use the actual terrain/elevated anchor so the
      // broader wave cannot sink through a sloping patch of ground.
      const lip=Math.max(0,w)/Math.max(.1,width);
      const h=.48+k*.23+.31*Math.sin(a+.38)+.32*q+.26*u+
        w*(.22+.16*Math.cos(a*1.6))+curl*lip*lip*(.69+.38*Math.sin(q*Math.PI));
      return [wx,effectGroundY(e,wx,wz,0)+Math.max(.12,h),wz];
    };
    const alpha=(q:number)=>fade*Math.pow(Math.sin(Math.PI*q),1.05)*(.60+.40*q);
    for(let i=0;i<30;i++){
      const a=i/30,b=(i+1)/30,A=P(a,0),B=P(b,0);
      const fa=alpha(a),fb=alpha(b);
      const w=width*Math.sin(Math.PI*(a+b)*.5);
      const C=P(a,w*.59),D=P(b,w*.59),E=P(a,w*1.03),F=P(b,w*1.03);
      quad(m,P(a,-w),P(b,-w),B,A,0x3c1f91,0x6a8df8,0,0,fb*.91,fa*.91);
      quad(m,A,B,D,C,0x5baef9,0x5942c7,fa*.95,fb*.95,fb*.52,fa*.52);
      quad(m,C,D,F,E,0x5e3fc6,0x4c32a4,fa*.52,fb*.52,0,0);
      ray(m,A,B,.035,.037,fa*.91,fb*.91,0x4c8cff,0xd1f4ff,2.8);
      // The crest is part of the same sheet, not a second travelling ring.
      ray(m,C,D,.016,.018,fa*curl*.46,fb*curl*.46,0x806aff,0xb7caff,2.65);
    }
  }
}
// Air displaced by the committed charged cut erupts through the rolled
// sheath. Its short cross-flash and rising pressure fans have a common
// world anchor, so neither the character nor the moving blade drags them.
export function chargedPressureBeat(age:number){
  const u=clamp((age-.025)/.42);
  const push=1-(1-u)**2.5;
  const power=smooth((age-.016)/.069)*(1-smooth((age-.135)/.32));
  const flash=smooth(age/.049)*(1-smooth((age-.10)/.135));
  return {u,push,power,flash};
}
export function chargedPressure(m:Mesh,e:WindEvent,t:number){
  const age=t-e.time;
  if(e.kind!=='heavystrike'||age<0||age>=.455)return;
  const {u,push,power,flash}=chargedPressureBeat(age);
  const F:Point=[Math.sin(e.angle),0,Math.cos(e.angle)],R:Point=[Math.cos(e.angle),0,-Math.sin(e.angle)];
  const P=(d:number,x:number,h:number):Point=>{
    const wx=e.x+F[0]*d+R[0]*x,wz=e.z+F[2]*d+R[2]*x;
    return [wx,effectGroundY(e,wx,wz,Math.max(.15,h)),wz];
  };
  // The pressure crest lights the entire width briefly, then leaves just
  // the existing independent crescents and the two rolled wake surfaces.
  const core=P(2.15,0,1.27+.85*push);
  starFlare(m,core,R,.95+2.10*push,flash*.97,0x52d6ff,0xeaffff,1.45);
  // Tapered, curved, three-dimensional fans with a soft cyan centreline.
  // They grow away from the core, feather to transparent and rise as one
  // pulse rather than materialising as opaque straight cards.
  for(let k=0;k<8;k++){
    const seed=e.id*43+k*79,a=(k+.31)*TAU/8+.30*(noise(seed)-.5);
    const range=(2.7+2.05*noise(seed+1))*(.32+.68*push);
    const height=(2.3+2.65*noise(seed+2))*(.28+.72*push);
    const side=(k%2?1:-1)*(.18+.34*noise(seed+3));
    const center=(q:number,w:number):Point=>{
      const r=range*q,curve=side*q*q;
      return P(2.15+Math.cos(a)*r*.76-Math.sin(a)*curve+w*Math.sin(a),
        Math.sin(a)*r+Math.cos(a)*curve-w*Math.cos(a),
        1.04+.66*push+height*q*q+.15*w);
    };
    const opacity=(q:number)=>power*(.35+.65*Math.sin(Math.PI*q))*(1-q)**.52*(.55+.45*noise(seed+4));
    const width=(q:number)=>(.10+.58*Math.sin(Math.PI*q)**.8)*(.65+.35*push);
    for(let i=0;i<9;i++){
      const p=i/9,q=(i+1)/9,fa=opacity(p),fb=opacity(q),wa=width(p),wb=width(q);
      const A=center(p,0),B=center(q,0);
      quad(m,center(p,-wa),center(q,-wb),B,A,0x387fd6,0x9feaff,0,0,fb*.94,fa*.94);
      quad(m,A,B,center(q,wb),center(p,wa),0x9feaff,0x487be0,fa*.94,fb*.94,0,0);
      ray(m,A,B,.036*(1-u*.35),.028*(1-u*.35),fa*.70,fb*.70,0x64c4ff,0xd4faff,4);
    }
  }
}
// The reference's committed thrust briefly resembles air compressed into
// a luminous lenticular shell. It blooms at the fixed strike point, opens
// wider than the actor, then splits into two feathered pressure surfaces.
// This is independent of the existing travelling cuts and radial fans.
export function chargedLensBeat(age:number){
  const u=smooth((age-.035)/.31);
  const power=smooth((age-.035)/.065)*(1-smooth((age-.19)/.29));
  return {u,power,r:1.04+2.18*u,depth:.74+1.23*u,halfHeight:.47+.50*u};
}
export function chargedLens(m:Mesh,e:WindEvent,t:number){
  const age=t-e.time;if(e.kind!=='heavystrike'||age<0||age>=.48)return;
  const b=chargedLensBeat(age);if(b.power<.003)return;
  const F:Point=[Math.sin(e.angle),0,Math.cos(e.angle)],R:Point=[Math.cos(e.angle),0,-Math.sin(e.angle)];
  const P=(a:number,s:number):Point=>{
    const waist=1-.31*s*s;
    const twist=a+.18*s+.10*b.u;
    const xx=Math.sin(twist)*b.r*waist,dd=2.15+Math.cos(twist)*b.depth*waist;
    const x=e.x+F[0]*dd+R[0]*xx,z=e.z+F[2]*dd+R[2]*xx;
    const h=1.37+.39*b.u+s*b.halfHeight+.075*Math.sin(a*3);
    return [x,effectGroundY(e,x,z,0)+Math.max(.18,h),z];
  };
  // Opposing curved translucent bands, linked to a short bright waist.
  // Wider panels feather towards zero to keep enemy/character legible.
  const opacity=(a:number)=>b.power*(.66+.34*Math.sin(a*2+.7)**2);
  for(let i=0;i<36;i++){
    const a=TAU*i/36,c=TAU*(i+1)/36,fa=opacity(a),fc=opacity(c);
    for(const side of [-1,1]){
      const A=P(a,0),B=P(c,0),C=P(c,.48*side),D=P(a,.48*side);
      quad(m,A,B,C,D,0x82e0ff,0x4d83ea,fa*.34,fc*.34,fc*.16,fa*.16);
      quad(m,D,C,P(c,side),P(a,side),0x4d83ea,0x7867be,fa*.16,fc*.16,0,0);
    }
    const seam=(a:number)=>.36+.64*Math.sin(a*2+.7)**4;
    ray(m,P(a,0),P(c,0),.033,.033,fa*seam(a),fc*seam(c),0x3aa6ff,0xe6fcff,3.8);
  }
}
// The charged draw has an outer pressure envelope that contracts into
// the central glyph. The segmented champagne rim is deliberately not a
// full dodge circle: two opposed arcs sweep inward and break up at release.
export function chargedGatherBeat(age:number){
  const u=smooth((age-.05)/.40);
  const power=smooth((age-.035)/.115)*(1-smooth((age-.29)/.22));
  // The champagne arcs briefly meet as a near-complete outer pressure
  // halo, then separate as the smaller blue core contracts. This belongs
  // only to the ordinary charged wind-up, never the dodge/counter.
  const join=smooth((age-.06)/.11)*(1-smooth((age-.238)/.15));
  return {power,r:2.28-1.42*u,turn:.24+1.24*u,u,join};
}
function chargedGather(m:Mesh,e:WindEvent,age:number){
  const {power,r,turn,u,join}=chargedGatherBeat(age);
  if(power<.004)return;
  const F:Point=[Math.sin(e.angle),0,Math.cos(e.angle)],R:Point=[Math.cos(e.angle),0,-Math.sin(e.angle)];
  const P=(d:number,x:number,h:number):Point=>[e.x+F[0]*d+R[0]*x,e.y+h,e.z+F[2]*d+R[2]*x];
  for(let k=0;k<2;k++){
    const path=(q:number,w:number):Point=>{
      const a=turn+k*Math.PI+(q-.5)*Math.PI*(.78+.22*join);
      const radius=r+w;
      return P(.33+Math.sin(a)*radius*(.32-.19*join),Math.cos(a)*radius,1.3+Math.sin(a)*radius*(.85+.11*join));
    };
    for(let i=0;i<36;i++){
      const a=i/36,b=(i+1)/36;
      const f=(q:number)=>power*(join*.83+(1-join*.83)*Math.sin(q*Math.PI)**.82);
      const A=path(a,0),B=path(b,0),fa=f(a),fb=f(b);
      ray(m,A,B,.031+.013*join,.028+.013*join,fa*.96,fb*.96,0xe2be89,0xffffed,3.3);
      const width=(.26+.26*(1-u))*(join*.42+(1-join*.42)*Math.sin(Math.PI*(a+b)*.5));
      // A cyan translucent face underneath the rim shrinks with it.
      quad(m,path(a,-width),path(b,-width),B,A,0x263eaf,0x71b9f4,0,0,fb*.58,fa*.58);
      ray(m,path(a,-width*.30),path(b,-width*.30),.014,.016,fa*.40,fb*.40,0x3587ff,0xdafbff,3);
    }
  }
}
// The inner charge winds into a compact, three-dimensional knot before
// release, rather than three static nested diamonds. The outer champagne
// arcs are unchanged. Only the ordinary charged draw uses this material.
export function chargedCoreBeat(age:number,k:number){
  const local=age-(.125+k*.032);
  const u=smooth(local/.30);
  const power=smooth(local/.092)*(1-smooth((age-.438)/.162))*(1-.12*k);
  // Unfold the same knot into the strike's forward opening; lift it
  // just past the silhouette so the final pre-hit frames remain legible.
  const opening=smooth((age-.355)/.145);
  return {power,r:1.24-.66*u+.27*opening,turn:k*TAU/3+1.75*u,u,lift:.39*opening};
}
// The compact core is carried forward by the committed lunge, then
// released at the actual impact point. The outer arcs remain in space.
export function chargedCoreAnchor(e:WindEvent,age:number,anchor?:Point):Point{
  const origin:Point=[e.x,e.y,e.z];
  return anchor?lerp(origin,anchor,smooth((age-.30)/.18)):origin;
}
export function chargedHandoffLight(age:number){
  return chargedCoreBeat(age,0).power*.71*smooth((age-.32)/.115);
}
function chargedCore(m:Mesh,e:WindEvent,age:number,anchor?:Point){
  const R:Point=[Math.cos(e.angle),0,-Math.sin(e.angle)],F:Point=[Math.sin(e.angle),0,Math.cos(e.angle)];
  const origin=chargedCoreAnchor(e,age,anchor);
  const P=(d:number,x:number,h:number):Point=>[origin[0]+F[0]*d+R[0]*x,origin[1]+h,origin[2]+F[2]*d+R[2]*x];
  for(let k=0;k<3;k++){
    const b=chargedCoreBeat(age,k);if(b.power<.004)continue;
    const tilt=.54+k*.64,axis=b.turn;
    const path=(q:number,w:number):Point=>{
      const a=axis+(q-.5)*Math.PI*1.52;
      const taper=Math.sin(Math.PI*q)**.64,r=b.r+w*taper;
      const x=Math.cos(a)*r,y=Math.sin(a)*r,d=Math.sin(a)*r*Math.sin(tilt);
      return P(.64+d,x*Math.cos(tilt)+y*.22,1.64+b.lift+y*Math.cos(tilt)+x*.19);
    };
    const f=(q:number)=>b.power*Math.sin(Math.PI*q)**.65;
    for(let i=0;i<24;i++){
      const a=i/24,c=(i+1)/24,A=path(a,0),B=path(c,0),fa=f(a),fb=f(c);
      const width=.24+.11*(1-b.u);
      quad(m,path(a,-width),path(c,-width),B,A,0x293dba,0x51c4fc,0,0,fb*.92,fa*.92);
      ray(m,A,B,.025,.025,fa*.92,fb*.92,0x4caeff,0xeaffff,3.8);
    }
  }
  const b=chargedCoreBeat(age,0);
  starFlare(m,P(.64,0,1.64+b.lift),R,.56+.42*b.u,b.power*.93,0x77ddff,0xfffffb,1.38);
}
function chargedBlade(m:Mesh,e:WindEvent,t:number,impact:boolean,ordinary=true,anchor?:Point){
  const age=t-e.time,u=clamp(age/(impact?1.05:.85));if(age<0||u>=1)return;
  const F:Point=[Math.sin(e.angle),0,Math.cos(e.angle)],R:Point=[Math.cos(e.angle),0,-Math.sin(e.angle)];
  const P=(d:number,x:number,h:number):Point=>[e.x+F[0]*d+R[0]*x,e.y+h,e.z+F[2]*d+R[2]*x];
  if(!impact){
    if(ordinary)chargedGather(m,e,age);
    const charge=smooth(age/.23),fade=smooth(age/.055)*(1-smooth((age-.34)/.32));
    const r=1.35*(1-.64*charge),center=P(.33,0,1.3);
    if(ordinary)chargedCore(m,e,age,anchor);
    else for(let k=0;k<3;k++){
      const a=age*3.25+k*TAU/3,scale=r*(1-.16*k),pitch=.52+k*.4;
      const Q=(j:number)=>P(.33+Math.sin(j*TAU/4+a)*scale*Math.sin(pitch),Math.cos(j*TAU/4+a)*scale,1.3+Math.sin(j*TAU/4+a)*scale*Math.cos(pitch));
      for(let j=0;j<4;j++)ray(m,Q(j),Q(j+1),.024,.019,fade*.9,fade*.9,0x5388ff,0xdfffff,3.8);
    }
    const glyph=ordinary&&anchor?lerp(center,[anchor[0]+F[0]*.33,anchor[1]+1.3,anchor[2]+F[2]*.33],smooth((age-.30)/.18)):center;
    starFlare(m,glyph,R,.38+.55*charge,fade*charge,0x7eacff,0xffffff,1.32);
    return;
  }
  chargedWake(m,e,t);
  chargedPressure(m,e,t);
  chargedLens(m,e,t);
  const {front,tail,fade}=heavyReleaseBeat(age);
  if(front-tail<.003||fade<.003)return;
  // Two distinct world-space cutting fronts. The brief second-wave
  // offset is visual only, the actual strike still owns one hit event.
  for(let k=0;k<2;k++){
    const arc=chargedArcBeat(age,k);
    if(arc.fade<.003||arc.front-arc.tail<.003)continue;
    const side=k===0?-1:1,tilt=k===0?.73:-.56;
    const run=arc.front-arc.tail,spread=2.1+1.15*smooth(arc.local/.17);
    const path=(q:number,w:number):Point=>{
      const a=(q-.5)*Math.PI*1.1;
      const b=chargedArcProfile(q,arc.local,k);
      const reach=(spread+w*.80)*Math.sin(a),rise=(1.16+w)*Math.cos(a);
      const depth=arc.tail+run*(.18+.82*Math.cos(a*.81))-.43*k+b.twist*w;
      const lean=tilt+b.twist*.35;
      const r=reach*Math.cos(lean)-rise*Math.sin(lean)+side*.16;
      const h=1.28+reach*Math.sin(lean)+rise*Math.cos(lean);
      return P(depth,r,h);
    };
    for(let i=0;i<54;i++){
      const a=i/54,b=(i+1)/54;
      const pa=chargedArcProfile(a,arc.local,k),pb=chargedArcProfile(b,arc.local,k);
      const alphaA=arc.fade*Math.sin(Math.PI*a)**.66,alphaB=arc.fade*Math.sin(Math.PI*b)**.66;
      const wa=(k===0?1.12:1.28)*pa.width,wb=(k===0?1.12:1.28)*pb.width;
      const A=path(a,0),B=path(b,0),I=path(a,-wa*.37),J=path(b,-wb*.37);
      quad(m,path(a,-wa),path(b,-wb),J,I,0x263fc8,0x4ab6ef,0,0,alphaB*.52,alphaA*.52);
      quad(m,I,J,B,A,0x4ab6ef,0xb6faff,alphaA*.52,alphaB*.52,alphaB*.94,alphaA*.94);
      quad(m,A,B,path(b,wb*.44),path(a,wa*.44),0xe2ffff,0x5683ed,alphaA,alphaB,0,0);
      ray(m,A,B,pa.bevel,pb.bevel,alphaA*pa.light,alphaB*pb.light,0x368aff,0xf5ffff,3.8);
    }
  }
  const coreA=P(tail,0,1.05),coreB=P(front,0,1.12);
  ray(m,coreA,coreB,.009,.088,fade*.20,fade,0x397dff,0xedffff,4.5);
  starFlare(m,coreB,R,1.16*(1-.42*u),fade,0x519bff,0xf5ffff,1.6);
  for(let k=0;k<6;k++){
    const side=k%2?-1:1,offset=.26+.26*Math.floor(k/2);
    const a=P(tail,side*offset,.35+.08*k),b=P(front*.85+tail*.15,side*(offset+.34*u),.55+.10*k);
    ray(m,a,b,.005,.024,0,fade*.55,0x5e9aff,0xc3eeff,3);
  }
}
// A short blue expansion catches the eye first. Its rim turns pale gold,
// then unthreads into curved fragments at the *old* position of the dodge.
export function evadeBeat(age:number){
  const u=clamp(age/.58);
  const flash=smooth(age/.027)*(1-smooth((age-.075)/.16));
  const blue=smooth(age/.037)*(1-smooth((age-.09)/.30));
  const gold=smooth((age-.065)/.08)*(1-smooth((age-.26)/.30));
  const radius=.56+2.35*(1-(1-smooth(u/.81))**2);
  return {flash,blue,gold,radius,u};
}
// The strongest part of a perfect evade is a thin, nearly closed pale
// gold ring. Afterwards its angular segments unthread at slightly
// different moments; the orthogonal depth hint stays restrained.
export function evadeRimProfile(age:number,a:number){
  const breakUp=smooth((age-.255)/.28);
  const twist=age*3.4;
  const phase=.5+.5*Math.cos(a*3+twist);
  const gap=1-smooth((breakUp-(.30+.54*phase))/.28);
  const primary=(.91+.09*Math.sin(a*2-twist))*gap;
  const cross=(.49+.14*Math.cos(a*2+twist))*(1-.38*breakUp)*gap;
  return {primary,cross,width:.012+.021*(1-.66*breakUp)*(.86+.14*phase)};
}
function dodgeHalo(m:Mesh,e:WindEvent,t:number){
  const age=t-e.time;if(age<0||age>=.58)return;
  const {flash,blue,gold,radius:r,u}=evadeBeat(age);
  const F:Point=[Math.sin(e.angle),0,Math.cos(e.angle)],R:Point=[Math.cos(e.angle),0,-Math.sin(e.angle)];
  const P=(a:number,h:number,rad=r,turn=0):Point=>{
    const c=Math.cos(turn),s=Math.sin(turn),x=Math.cos(a)*rad,d=Math.sin(a)*rad*.26;
    return [e.x+R[0]*(x*c-d*s)+F[0]*(x*s+d*c),e.y+1.04+Math.sin(a)*rad*.83+h,e.z+R[2]*(x*c-d*s)+F[2]*(x*s+d*c)];
  };
  const arcFade=(a:number)=>.5+.5*Math.sin(a*2-age*3);
  for(let i=0;i<64;i++){
    const a=TAU*i/64,b=TAU*(i+1)/64;
    const mask=.45+.55*arcFade(a);
    const ga=evadeRimProfile(age,a),gb=evadeRimProfile(age,b);
    ray(m,P(a,0),P(b,0),ga.width,gb.width,gold*ga.primary,gold*gb.primary,0xe5ac65,0xfff9ea,4.0);
    // A perpendicular, slightly tilted rim prevents the cue from turning
    // into an invisible edge when the player dodges across the camera.
    const flip=Math.PI*.5-.13;
    ray(m,P(a,0,r*.96,flip),P(b,0,r*.96,flip),.022,.022,gold*ga.cross,gold*gb.cross,0xe9b86d,0xfff4d0,3.5);
    if(blue>.005){
      const ra=r*.94;
      const A=P(a+.07,.018,ra),B=P(b+.07,.018,ra);
      ray(m,A,B,.041,.039,blue*mask,blue*mask,0x459cff,0xe5ffff,4.2);
      ray(m,P(a,.012,ra*.94,flip),P(b,.012,ra*.94,flip),.026,.025,blue*.61,blue*.61,0x5ca7ff,0xdfffff,3.2);
      const fa=blue*mask*.53;
      quad(m,P(a+.07,0,ra*.87),P(b+.07,0,ra*.87),B,A,0x375dff,0xa0e8ff,0,0,fa,fa);
    }
  }
  starFlare(m,[e.x,e.y+1.08,e.z],R,1.22,flash,0xded7a7,0xffffff,1.75);
  for(let k=0;k<4;k++){
    const a=k*TAU/4+age*.82,f=gold*(1-.38*u);
    const q=P(a,0,r*(1.025+.15*u)),v=P(a+.22,.014,r*(1.15+.22*u));
    ray(m,q,v,.038,.002,f,0,0xffdca0,0xffffff,4);
  }
}
// The response is a wide, horizontal wave thrown around the target, not a
// second copy of the straight charged slash.
export function counterWaveBeat(age:number){
  const u=clamp(age/1.12);
  const reach=1.36+4.0*(1-Math.pow(1-clamp(age/.39),2.65));
  const head=smooth((age+.028)/.20),tail=smooth((age-.14)/.55);
  const fade=smooth(age/.026)*(1-smooth((age-.34)/.78));
  return {reach,head,tail,fade,u};
}
// The counter winds up as two twisting pressure ribbons, not the old
// rigid diamond outlines. They close around the committed displacement,
// then stretch forwards into the actual horizontal release.
export function counterCoilBeat(age:number,k:number){
  const local=age-k*.035;
  const wind=smooth(local/.22),release=smooth((age-.26)/.17);
  const power=smooth(local/.075)*(1-smooth((age-.415)/.115))*(1-.18*k);
  return {power,wind,release,radius:.73+.66*wind-.48*release,
    turn:k*Math.PI+wind*2.15+release*1.10,
    head:smooth((local+.025)/.17),tail:smooth((age-.32)/.21)};
}
export function counterCoilAnchor(e:WindEvent,age:number,anchor?:Point):Point{
  const origin:Point=[e.x,e.y,e.z];
  return anchor?lerp(origin,anchor,smooth((age-.065)/.29)):origin;
}
export function counterCoil(m:Mesh,e:WindEvent,age:number,anchor?:Point){
  if(e.kind!=='counter'||age<0||age>=.53)return;
  const origin=counterCoilAnchor(e,age,anchor);
  const R:Point=[Math.cos(e.angle),0,-Math.sin(e.angle)],F:Point=[Math.sin(e.angle),0,Math.cos(e.angle)];
  const P=(d:number,x:number,h:number):Point=>[origin[0]+F[0]*d+R[0]*x,origin[1]+h,origin[2]+F[2]*d+R[2]*x];
  for(let k=0;k<2;k++){
    const cue=counterCoilBeat(age,k);if(cue.power<.003)continue;
    const tilt=(.68+k*.66)*(1-.68*cue.release);
    const path=(q:number,w:number):Point=>{
      const a=cue.turn+(q-.5)*Math.PI*1.67;
      const r=cue.radius*(.88+.12*q)+w;
      const x=Math.cos(a)*r,d=Math.sin(a)*r;
      return P(.18+.64*cue.release+d*Math.cos(tilt),x,
        1.26+d*Math.sin(tilt)+(.39+.26*cue.wind)*(q-.5));
    };
    const mask=(q:number)=>cue.power*Math.sin(Math.PI*q)**.62*
      smooth((cue.head-q+.06)/.14)*smooth((q-cue.tail+.09)/.18);
    const width=(q:number)=>Math.sin(Math.PI*q)**.75*(.33+.30*cue.wind-.16*cue.release);
    for(let i=0;i<32;i++){
      const a=i/32,b=(i+1)/32,fa=mask(a),fb=mask(b);
      if(fa+fb<.004)continue;
      const A=path(a,0),B=path(b,0),wa=width(a),wb=width(b);
      quad(m,path(a,-wa),path(b,-wb),B,A,0x293fdd,0x69d7ff,0,0,fb*.85,fa*.85);
      quad(m,A,B,path(b,wb*.33),path(a,wa*.33),0xb7f3ff,0x5b70fa,fa*.81,fb*.81,0,0);
      ray(m,A,B,.041,.039,fa,fb,0x4b9dff,0xe9ffff,4.4);
    }
    const p=path(cue.head,0);starFlare(m,p,R,.40+.27*cue.wind,cue.power*Math.sin(Math.PI*cue.head)**.6,0x6dccff,0xeaffff,1.35);
  }
}
function counterCut(m:Mesh,e:WindEvent,t:number,impact:boolean,anchor?:Point){
  if(!impact){counterCoil(m,e,t-e.time,anchor);return;}
  const age=t-e.time;if(age<0||age>=1.12)return;
  const {reach,head,tail,fade,u}=counterWaveBeat(age);
  const F:Point=[Math.sin(e.angle),0,Math.cos(e.angle)],R:Point=[Math.cos(e.angle),0,-Math.sin(e.angle)];
  const P=(q:number,w:number,k:number,fold=0):Point=>{
    const turn=1.48+(k?0:.23*smooth((age-.04)/.28));
    const a=(q-.5)*Math.PI*turn+k*.23+age*.85;
    const r=reach*(1-.15*k)+w;
    const x=Math.sin(a)*r,d=1.45+age*2.15+Math.cos(a)*r*.69;
    const wx=e.x+F[0]*d+R[0]*x,wz=e.z+F[2]*d+R[2]*x;
    const h=.84+Math.sin(a)*(.36+.16*k)+.20*Math.sin(a*2)+k*.18+fold;
    return [wx,effectGroundY(e,wx,wz,h),wz];
  };
  for(let k=0;k<2;k++){
    const delay=k*.075,lead=smooth((age-delay+.028)/.20),trail=smooth((age-delay-.14)/.55);
    if(age<delay||lead<trail)continue;
    // The existing two sweeping crescents are continuous curved sheets:
    // an inward concavity, a bright spine and an upward rolled outer lip.
    // Calculate widths at the shared endpoints rather than per segment,
    // so the adjacent faces cannot show cracks as the arc unfurls.
    const profile=(q:number)=>{
      const taper=Math.pow(Math.max(0,Math.sin(Math.PI*q)),.80);
      const width=(.92+.32*smooth(age/.18))*(1-.38*k)*taper;
      const curl=(.20+1.04*smooth((age-delay-.025)/.24))*
        (1-.33*k)*taper*(1-.50*smooth((age-.52)/.36));
      return [P(q,-width*1.12,k,-curl*.12),P(q,-width*.39,k,curl*.12),
        P(q,0,k),P(q,width*.58,k,curl*.62),P(q,width*.87,k,curl)];
    };
    for(let i=0;i<38;i++){
      const a=i/38,b=(i+1)/38;
      const mask=(q:number)=>fade*Math.sin(Math.PI*q)**.67*smooth((lead-q+.06)/.13)*smooth((q-trail+.08)/.17)*(1-.37*k);
      const fa=mask(a),fb=mask(b);
      if(fa+fb<.005)continue;
      const A=profile(a),B=profile(b);
      quad(m,A[0],B[0],B[1],A[1],k?0x30237d:0x162f9b,0x4577df,0,0,fb*.27,fa*.27);
      quad(m,A[1],B[1],B[2],A[2],k?0x4936b2:0x2454c8,0x83dcff,fa*.27,fb*.27,fb*.85,fa*.85);
      quad(m,A[2],B[2],B[3],A[3],0xe2ffff,k?0x7771ff:0x3492ff,fa*.91,fb*.91,fb*.40,fa*.40);
      quad(m,A[3],B[3],B[4],A[4],k?0x8570f2:0x75dfff,0x343bcb,fa*.47,fb*.47,0,0);
      ray(m,A[2],B[2],.052,.044,fa,fb,k?0x8373ff:0x37a6ff,0xf2ffff,4);
      if(k===0)ray(m,A[3],B[3],.019,.019,fa*.64,fb*.64,0x499eff,0xd4faff,3.8);
    }
  }
  const span=smooth((age+.015)/.10)*(1-smooth((age-.14)/.25));
  starFlare(m,P(head,0,0),R,.82+1.18*span,fade*span,0x8bc4ff,0xf1ffff,1.4);
  const base=(q:number):Point=>P(q,-reach*.18,0);
  ray(m,base(tail),base(head),.009,.033,fade*.25,fade*.75,0x76bdff,0xe9ffff,3.2);
  const recede=1-u;
  if(recede>.1){
    const c=P(.50,0,0);
    ray(m,[e.x,e.y+.20,e.z],[c[0],effectGroundY(e,c[0],c[2],.20),c[2]],.012,.045,0,fade*.67,0x4f80ff,0xccf7ff,3);
  }
}
// A sword streak should trace the fast-moving tip, not leave the entire
// blade as a stack of translucent quads. Use bounded Hermite interpolation
// on the recorded world-space blade endpoints, never across attack chains.
function sameTrace(a:Sample|undefined,b:Sample|undefined){
  return !!a&&!!b&&Math.abs(a.chain-b.chain)<1e-4&&b.time-a.time<=.13&&
    b.time>a.time&&delta(a.b,b.b)<2.6;
}
function tracePoint(A:Point,B:Point,prev:Point,next:Point,u:number):Point{
  const v=u*u,w=v*u;
  return A.map((x,k)=>{
    const y=B[k],ma=(y-prev[k])*.35,mb=(next[k]-x)*.35;
    return clamp((2*w-3*v+1)*x+(w-2*v+u)*ma+(-2*w+3*v)*y+(w-v)*mb,Math.min(x,y),Math.max(x,y));
  }) as Point;
}
function swordTrace(m:Mesh,samples:Sample[],t:number){
  const life=.27;
  for(let i=1;i<samples.length;i++){
    const a=samples[i-1],b=samples[i];if(!sameTrace(a,b))continue;
    const prev=sameTrace(samples[i-2],a)?samples[i-2]:a,next=sameTrace(b,samples[i+1])?samples[i+1]:b;
    const speed=delta(a.b,b.b)/Math.max(.001,b.time-a.time);
    // Stationary guard, anticipation and idle settling should not emit a streak.
    const energy=smooth((speed-1.6)/8.8);if(energy<.015)continue;
    const point=(u:number,k:number):Point=>{
      const h=tracePoint(a.a,b.a,prev.a,next.a,u),tip=tracePoint(a.b,b.b,prev.b,next.b,u);
      const age=t-(a.time+(b.time-a.time)*u);
      const power=((a.weight??1)*(1-u)+(b.weight??1)*u);
      const taper=(.18+.28*energy)*(.34+.66*(1-clamp(age/life)))*(.30+.70*power);
      return lerp(h,tip,1-taper*(1-k));
    };
    const alpha=(u:number)=>Math.pow(1-clamp((t-(a.time+(b.time-a.time)*u))/life),1.6)*energy*((a.weight??1)*(1-u)+(b.weight??1)*u);
    // The thin white-blue outer filament follows the actual tip. A soft
    // inward wake tapers toward the hilt; no filled blade-sized afterimage.
    const bands=[[0,0],[.28,.15],[.66,.47],[.89,.86],[1,1],[1.025,0]];
    const colors=[0x2351cc,0x307cff,0x4ab9ff,0x9feaff,0xf5ffff,0x6bbdff];
    const steps=Math.max(2,Math.min(5,Math.ceil((b.time-a.time)/.012)));
    for(let j=0;j<steps;j++){
      const u=j/steps,v=(j+1)/steps,fa=alpha(u),fb=alpha(v);
      if(fa+fb<.008)continue;
      for(let k=0;k<bands.length-1;k++){
        const [p,ap]=bands[k],[q,aq]=bands[k+1];
        quad(m,point(u,p),point(v,p),point(v,q),point(u,q),colors[k],colors[k+1],ap*fa*.9,ap*fb*.9,aq*fb*.9,aq*fa*.9);
      }
    }
  }
}
export class WindGeometry{
  // The renderer uploads immediately, so it can re-use its two allocations.
  // Default callers still receive a stable snapshot from build().
  private readonly streaming: Mesh | null;
  private readonly solid=new Mesh();
  constructor(stream=false){this.streaming=stream?new Mesh():null;}
  solidData(){return this.solid.finish();}
  private sword:Sample[]=[];
  private dash:Sample[]=[];
  private dive:Sample[]=[];
  private launch:Sample[]=[];
  reset(){this.sword=[];this.dash=[];this.dive=[];this.launch=[];}
  // Retain the actual foot positions from the ascent, not a beam parented
  // to the current character. A new jump or a time gap cannot join the old tail.
  sampleLaunch(t:number,chain:number,left:Point,right:Point){
    const p=this.launch[this.launch.length-1];
    if(p&&p.chain===chain&&t-p.time<.024)return;
    this.launch.push({time:t,chain,a:[...left],b:[...right]});
  }
  sampleSword(t:number,chain:number,hilt:Point,tip:Point,weight=1){
    const previous=this.sword[this.sword.length-1];
    if(previous&&Math.abs(previous.chain-chain)<1e-4&&t-previous.time<.012)return;
    this.sword.push({time:t,chain,a:[...hilt],b:[...tip],weight:clamp(weight)});
  }
  sampleDash(t:number,chain:number,left:Point,right:Point){
    const previous=this.dash[this.dash.length-1];
    if(previous&&previous.chain===chain&&t-previous.time<.016)return;
    this.dash.push({time:t,chain,a:[...left],b:[...right]});
  }
  sampleDive(t:number,chain:number,left:Point,right:Point){
    const p=this.dive[this.dive.length-1];
    if(p&&p.chain===chain&&t-p.time<.012)return;
    this.dive.push({time:t,chain,a:[...left],b:[...right]});
  }
  build(t:number,events:readonly WindEvent[],cinematicSide=1,seal?:{age:number;origin:Point;face:number},swordTip?:Point,windup?:WindEvent,launch?:{age:number;origin:Point;face:number},recallCharge?:RecallCharge,chargedAnchor?:{id:number;point:Point}){
    this.sword=this.sword.filter(s=>t-s.time<.27&&t>=s.time);
    this.dash=this.dash.filter(s=>t-s.time<.55&&t>=s.time);
    this.dive=this.dive.filter(s=>t-s.time<.42&&t>=s.time);
    this.launch=this.launch.filter(s=>t-s.time<.29&&t>=s.time);
    const m=this.streaming??new Mesh();
    m.clear();this.solid.clear();
    const bridge=(samples:Sample[],life:number,isDash:boolean)=>{
      for(let i=1;i<samples.length;i++){
        const a=samples[i-1],b=samples[i];
        if(a.chain!==b.chain||b.time-a.time>.13||delta(a.b,b.b)>2.6)continue;
        const alphaA=Math.pow(1-clamp((t-a.time)/life),1.25)*(isDash?.67:.68);
        const alphaB=Math.pow(1-clamp((t-b.time)/life),1.25)*(isDash?.67:.68);
        for(let j=0;j<4;j++){
          const u=j/4,v=(j+1)/4,mask=(s:number)=>Math.pow(Math.sin(s*Math.PI),.7);
          quad(m,lerp(a.a,a.b,u),lerp(b.a,b.b,u),lerp(b.a,b.b,v),lerp(a.a,a.b,v),isDash?0x38b7d6:0x355fce,isDash?0xcaffeb:0xd9f4ff,
            mask(u)*alphaA,mask(u)*alphaB,mask(v)*alphaB,mask(v)*alphaA);
        }
      }
    };
    swordTrace(m,this.sword,t);bridge(this.dash,.55,true);bridge(this.dive,.42,false);
    if(windup)drawStroke(m,windup,t);
    if(launch){
      launchGlyphs(m,launch.origin,launch.face,launch.age);
      for(let i=1;i<this.launch.length;i++){
        const a=this.launch[i-1],b=this.launch[i];
        if(a.chain!==b.chain||b.time-a.time>.105||delta(a.a,b.a)>1.75)continue;
        const alpha=(s:Sample)=>Math.pow(1-clamp((t-s.time)/.29),1.35)*smooth((s.time-s.chain)/.055);
        const fa=alpha(a),fb=alpha(b);
        for(const [u,w,k] of [[.08,.028,.95],[.5,.012,.48],[.92,.028,.95]]){
          ray(m,lerp(a.a,a.b,u),lerp(b.a,b.b,u),w*fa,w*fb,fa*k,fb*k,0x326ae9,0xecfcff,3.8);
        }
      }
    }
    for(const e of events){
      const age=t-e.time;if(age<0||age>=effectLifetime(e))continue;
      if(e.kind==='slash'){
        drawStroke(m,e,t);
        if(e.combo===4)prismFragments(this.solid,m,e,age);
      }else if(e.kind==='plungecharge'){plungeCharge(m,e,t);
      }else if(e.kind==='plunge'){
        plungeColumn(m,e,t);
      }else if(e.kind==='perfectdodge'){dodgeHalo(m,e,t);
      }else if(e.kind==='counter'||e.kind==='counterstrike'){counterCut(m,e,t,e.kind==='counterstrike',chargedAnchor?.id===e.id?chargedAnchor.point:undefined);
      }else if(e.kind==='heavy'||e.kind==='heavystrike'){chargedBlade(m,e,t,e.kind==='heavystrike',true,chargedAnchor?.id===e.id?chargedAnchor.point:undefined);
      }else if(e.kind==='skill'){
        const landed=events.some(b=>b.kind==='skillburst'&&b.time-e.time>=.60&&b.time-e.time<=.71&&b.x===e.x&&b.y===e.y&&b.z===e.z);
        sigil(m,e,t);incomingSealBlade(m,e,t,landed);sealFragments(this.solid,m,e,age);
      }else if(e.kind==='skillburst'){sealRelease(m,e,t);
      }else if(e.kind==='recallburst'){recallCrest(m,e,t);
      }else if(e.kind==='shadow'){shadowSword(m,e,t,recallCharge);
      }else if(e.kind==='recall'){recallShadow(m,e,t);
      }else if(e.kind==='burst'){
        drawRift(m,this.solid,e,age,cinematicSide);
      }else if(e.kind==='ultimate'){
        if(age>=WORLD_RETURN)drawSeam(m,e,age);
        else drawStorm(m,e,age,cinematicSide,swordTip);
      }
      if(e.kind==='hit')impactRays(m,e,t);
      eventParticles(m,e,t);
    }
    if(seal)openingSigil(m,seal.age,seal.origin,seal.face);
    return m.finish();
  }
}
