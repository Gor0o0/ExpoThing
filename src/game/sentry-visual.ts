import { Mesh, type Point, TAU, clamp } from './mesh';
import { height } from './island';
import { band, ray } from './light';
import { smooth } from './animation';

// A distinct wind creature, not a reskin of the round purple spirit.
// Its broad mint body, folded leaf-like ears and little cream crest are
// readable at the same camera distance; no new textures or shader mode.
export function sentryBody(){
  const m=new Mesh(),teal=0x5ab6a8,shade=0x285e78,sea=0x347d8d,light=0xa7e3bb,cream=0xffebbc;
  m.ball(0,.70,0,.76,.61,.68,teal,shade,18,11,true);
  m.ball(0,.93,.12,.57,.37,.53,light,sea,16,9,true);
  m.ball(0,.49,.59,.29,.16,.095,0xf6daab,0xc0ad8e,14,7);
  for(const s of [-1,1]){
    m.ball(s*.28,.91,.60,.115,.143,.044,0x243b52,0x243b52);
    m.ball(s*.28-.024,.953,.64,.043,.049,.015,0xeafff8,0xeafff8);
    m.ball(s*.46,.74,.565,.104,.062,.025,0xe6b3a5,0xc58a7f);
    // Folded fin, with a bright front surface and darker true back.
    const A:Point=[s*.47,1.01,-.05],B:Point=[s*.96,1.43,-.35],C:Point=[s*.70,1.01,.22],D:Point=[s*.69,1.25,-.13];
    m.tri(A,B,D,0x47b4aa,cream,light);m.tri(D,B,C,light,0xf8e8c1,0x67cdbc);
    m.tri(C,B,A,sea,teal,shade);
    m.tube([s*.64,.49,-.10],[s*.86,.26,-.20],.14,.026,teal,9,shade);
  }
  m.tube([0,.27,-.05],[0,.06,-.31],.32,.045,sea,10,shade);
  m.tube([0,1.16,-.16],[0,1.54,-.22],.19,.05,0x95d1b3,10,sea);
  const tip:Point=[0,1.69,-.32],l:Point=[-.20,1.40,-.12],r:Point=[.20,1.40,-.12],b:Point=[0,1.37,-.43];
  m.tri(l,r,tip,cream,0xe8c871,0xffffea);m.tri(r,b,tip,0xd7b66b,light,cream);m.tri(b,l,tip,sea,0xf4dd9e,cream);
  return m;
}

// The amber outer circle is always the REAL damage radius. A thin
// travelling inner streak shows the countdown, without implying a
// smaller safe circle. Sample ground at every point instead of floating
// a flat disc over sloped grass.
export function sentryTelegraphBeat(left:number,duration:number){
  const u=clamp(1-left/duration);
  return {u,alpha:smooth(u/.15),warning:.45+.55*smooth((u-.48)/.52),front:.18+.76*u,flash:.38+.62*smooth((u-.75)/.25)};
}
export function sentryTelegraph(m:Mesh,x:number,z:number,left:number,duration:number,radius:number){
  if(left<=0||left>duration+.001)return;
  const b=sentryTelegraphBeat(left,duration);
  const P=(a:number,r:number,h=.075):Point=>{const px=x+Math.sin(a)*r,pz=z+Math.cos(a)*r;return[px,height(px,pz)+h,pz];};
  for(let i=0;i<48;i++){
    const a=TAU*i/48,c=TAU*(i+1)/48;
    const edge=b.alpha*b.warning;
    band(m,P(a,radius-.32),P(c,radius-.32),P(c,radius-.02),P(a,radius-.02),0xa44f36,0xffcb90,b.alpha*.05,b.alpha*.05,edge*.78,edge*.78);
    band(m,P(a,radius-.02),P(c,radius-.02),P(c,radius+.08),P(a,radius+.08),0xffefe0,0xf4a660,edge,edge,0,0);
    for(let k=0;k<4;k++){
      const lo=k*(radius-.32)/4,hi=(k+1)*(radius-.32)/4;
      band(m,P(a,lo),P(c,lo),P(c,hi),P(a,hi),0xaf503b,0xe49168,b.alpha*.16*k/4,b.alpha*.16*k/4,b.alpha*.16*(k+1)/4,b.alpha*.16*(k+1)/4);
    }
    const r=radius*b.front;
    if(i%6<4)ray(m,P(a,r,.095),P(c,r,.095),.012,.011,b.alpha*.37,b.alpha*.37,0xf5bd73,0xffe6c6,2.4);
  }
}
// Independent committed pulse: a rolled mint wave expands to the actual
// range in ~.15 s, then fades from the release origin, not the moving foe.
export function sentryPulseBeat(age:number,radius:number){
  const u=smooth(age/.15);
  return {r:radius*(.15+.85*u),power:smooth(age/.035)*(1-smooth((age-.15)/.31)),u};
}
export function sentryPulse(m:Mesh,x:number,z:number,age:number,radius:number){
  if(age<0||age>=.46)return;
  const b=sentryPulseBeat(age,radius);
  const P=(a:number,r:number,h:number):Point=>{const px=x+Math.sin(a)*r,pz=z+Math.cos(a)*r;return[px,height(px,pz)+h,pz];};
  for(let i=0;i<48;i++){
    const a=i/48*TAU,c=(i+1)/48*TAU;
    const ridge=(q:number)=>.13+.28*(.5+.5*Math.cos(q*4-age*12))*b.power;
    const width=.24+.37*b.u;
    const A=P(a,b.r,ridge(a)),B=P(c,b.r,ridge(c));
    band(m,P(a,Math.max(0,b.r-width),.085),P(c,Math.max(0,b.r-width),.085),B,A,0x287a95,0xb4fff2,0,0,b.power*.73,b.power*.73);
    band(m,A,B,P(c,Math.min(radius+.09,b.r+.12),.10),P(a,Math.min(radius+.09,b.r+.12),.10),0xdafff3,0x5ab5bd,b.power*.83,b.power*.83,0,0);
    ray(m,A,B,.019,.019,b.power*.8,b.power*.8,0x67ccb9,0xcaffef,3);
  }
}
