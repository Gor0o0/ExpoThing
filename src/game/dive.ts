import type { WindEvent } from './effects';
import { smooth } from './animation';
import { clamp, Mesh, type Point, TAU, mix } from './mesh';
import { band, flare, ray } from './light';
import { placement } from './placement';

export const shadowColors=[0x9b6cff,0x309fff,0x2bf7b2];
const core=[0xf1dfff,0xd7faff,0xd5ffec];

// A restrained takeoff trace: little angular air seals rise from the
// physical launch point rather than following the player. No keyed damage
// event or change to the jump trajectory is needed.
export function launchGlyphBeat(age:number,k:number){
  const u=clamp((age-.035-k*.055)/.40);
  const a=age-.035-k*.055;
  const power=a<0?0:smooth(a/.063)*(1-smooth((a-.13)/.27))*(1-.18*k);
  return {power,r:(.19+.13*k)*(.72+.75*smooth(u/.6)),
    height:.16+.47*k+1.00*smooth(u/.81),turn:k*.41+u*.88};
}
export function launchGlyphs(m:Mesh,origin:Point,face:number,age:number){
  if(age<0||age>=.56)return;
  for(let k=0;k<3;k++){
    const {power,r,height,turn}=launchGlyphBeat(age,k);
    if(power<.004)continue;
    const P=(j:number,w=1):Point=>{
      const a=face+turn+j*TAU/4;
      return [origin[0]+Math.sin(a)*r*w,origin[1]+height,origin[2]+Math.cos(a)*r*w];
    };
    for(let j=0;j<4;j++){
      const A=P(j),B=P(j+1);
      const Q=(u:number):Point=>[mixPoint(A[0],B[0],u),A[1],mixPoint(A[2],B[2],u)];
      ray(m,Q(.13),Q(.87),.015,.010,power*.76,power*.56,0x4ea6ff,0xd7faff,3.8);
      band(m,P(j,.78),P(j+1,.78),B,A,0x397dce,0x80e8ff,0,0,power*.29,power*.29);
    }
    const a=face+turn+.34,dx=Math.sin(a)*r*.58,dz=Math.cos(a)*r*.58;
    ray(m,[origin[0]+dx,origin[1]+Math.max(.09,height-.41),origin[2]+dz],
      [origin[0]+dx,origin[1]+height+.10,origin[2]+dz],.003,.009,0,power*.53,0x479cff,0xe6ffff,3.6);
  }
}
function mixPoint(a:number,b:number,u:number){return a+(b-a)*u;}

// A descending pressure blade composed of two crossing, tapering fins.
// The point belongs to the captured landing location, not the avatar.
// Each fin bows outward and fades towards the upper edge, leaving the
// existing bright ray as its spine.
function diveBlade(m:Mesh,P:(x:number,y:number,d?:number)=>Point,bottom:number,distance:number,
  height:number,radius:number,phase:number,power:number,drift=0){
  if(power<.004)return;
  for(let k=0;k<2;k++){
    const angle=phase+k*Math.PI*.5;
    const profile=(u:number,w:number):Point=>{
      const taper=Math.sin(Math.PI*u)**.78;
      const twist=angle+.52*u;
      const w2=radius*taper*w*(.83+.17*Math.sin(u*11+phase));
      return P(w2*Math.cos(twist),bottom+height*u,distance+drift*u+w2*Math.sin(twist));
    };
    const f=(u:number)=>power*(1-u*.68)*smooth(u/.062);
    for(let i=0;i<18;i++){
      const a=i/18,b=(i+1)/18,fa=f(a),fb=f(b);
      for(const side of [-1,1]){
        band(m,profile(a,side),profile(b,side),profile(b,0),profile(a,0),
          k?0x4d83ff:0x3371f6,0xc3fbff,0,0,fb*.68,fa*.68);
        ray(m,profile(a,side*.54),profile(b,side*.54),.019,.008,
          fa*.52,fb*.52,0x569bff,0xeaffff,3);
      }
    }
  }
}

// The airborne blade has a travelling front and a finite tail instead of
// an already-complete column extending to the sky. At contact the existing
// full impact column takes over at the captured landing location.
export function plungeNeedleBeat(age:number,targetOffset:number){
  const fall=smooth((age-.147)/.214);
  const power=fall*(1-smooth((age-.275)/.19));
  const bottom=1.52+(Math.min(.5,targetOffset+.49)-1.52)*fall;
  return {fall,power,bottom,length:1.28+2.35*fall,tip:.054+.037*fall};
}

// A curling tail stays at the jump apex. It accelerates in a vertical
// plane and thins towards its own tip while the hero travels away from it.
export function plungeCharge(m:Mesh,e:WindEvent,t:number){
  const age=t-e.time;if(age<0||age>=.52)return;
  const {point:P,R}=placement(e);
  const u=clamp(age/.348),fall=smooth((age-.147)/.214);
  const f=smooth(age/.061)*(1-smooth((age-.182)/.295));
  const reach=e.target?Math.hypot(e.target[0]-e.x,e.target[2]-e.z):1.24;
  const turn=smooth(u);
  for(let k=0;k<2;k++){
    const path=(s:number,w:number)=>{
      const phi=s*3.32+TAU*turn+k*Math.PI;
      const r=(.89+.31*turn+w)*(.58+.42*s);
      return P(r*Math.cos(phi),.92+r*Math.sin(phi)-.23*fall,
        reach*turn*.67+(s-.5)*.49+(k-.5)*.68);
    };
    for(let i=0;i<27;i++){
      const a=i/27,b=(i+1)/27;
      const alpha=f*Math.sin(a*Math.PI)**.62;
      band(m,path(a,-.28),path(b,-.28),path(b,0),path(a,0),0x2555fb,0x4eccff,0,0,.59*alpha,.59*alpha);
      ray(m,path(a,0),path(b,0),.027,.023,alpha,alpha,0x3e84ff);
    }
  }
  const needle=plungeNeedleBeat(age,e.target?e.target[1]-e.y:-1.14);
  const finish=P(0,needle.bottom,reach),top=needle.bottom+needle.length;
  // A small luminous cutting tip leads the finite taper.
  ray(m,P(0,top,reach),finish,.008,needle.tip,0,needle.power,0x57aeff,0xf5ffff,4.7);
  diveBlade(m,P,needle.bottom,reach,needle.length,.30+.23*fall,
    .45+turn*1.65,needle.power*.95);
  if(needle.power>.02)flare(m,finish,R,.22+.30*fall,needle.power*.70,0x68b4ff,0xf7ffff,.76);
  flare(m,P(.17,1.60,.53*reach),R,.94,f,0x7bafff);
}

// Keep the centre readable and concentrate the pressure into four moving
// lobes across the existing low wave, instead of an opaque circular floor.
export function plungeWaveMaterial(a:number,age:number){
  const crest=Math.pow(.5+.5*Math.cos(4*a-age*5.2+.22),3);
  return {core:.10+.04*crest,inner:.16+.12*crest,outer:.48+.34*crest,
    seam:.16+.76*crest,seamWidth:.013+.018*crest};
}
// The two principal impact fins travel out with the floor wave. Their
// base opens away from the contact and the folded face leans outward;
// the bright central pressure column is a separate effect.
export function plungeFinBeat(age:number){
  const u=smooth((age-.035)/.19);
  const energy=smooth(age/.045)*(1-smooth((age-.13)/.37))*
    smooth((age-.025)/.07)*(1-smooth((age-.20)/.28));
  return {energy,radius:.10+1.65*u,reach:.68+1.16*u,height:1.04+1.27*u,width:.20+.50*u};
}
export function plungeFins(m:Mesh,e:WindEvent,age:number){
  const {foot,point}=placement(e);
  const b=plungeFinBeat(age);
  if(b.energy<.004)return;
  for(const side of [-1,1]){
    const root=foot(side*b.radius,.14,.05);
    const anchor=point(side*b.radius,.14,.05);
    const surface=root[1]-anchor[1];
    const V=(u:number,w:number):Point=>{
      const taper=Math.sin(Math.PI*u)**.76*b.width;
      const p=point(side*(b.radius+b.reach*u-.47*w*taper),
        .14+b.height*(.26*u+.74*u**.80)+.58*w*taper,
        .05+.26*u+.18*Math.abs(w)*taper);
      p[1]+=surface;
      return p;
    };
    for(let i=0;i<16;i++){
      const u=i/16,v=(i+1)/16;
      const A=V(u,0),B=V(v,0);
      const f=(t:number)=>b.energy*(.66+.34*Math.sin(Math.PI*t));
      const fa=f(u),fb=f(v);
      band(m,V(u,-1),V(v,-1),B,A,0x3784ef,0xbefcff,fa*.26,fb*.26,fb*.88,fa*.88);
      band(m,A,B,V(v,1),V(u,1),0x92eaff,0x3064ef,fa*.85,fb*.85,fb*.40,fa*.40);
      ray(m,A,B,.025,.014,fa*.84,fb*.77,0x4ab8ff,0xeaffff,3);
    }
  }
}

// Four pressure lobes unfurl from a single ground contact. The shape
// travels with the outgoing front; its alternating valleys let the world
// remain visible instead of producing a rigid circular luminous plate.
export function plungeFrontProfile(a:number,age:number,wave:number){
  const crest=(.5+.5*Math.cos(4*a-age*5.2+.22))**1.55;
  const curl=.075*Math.sin(7*a-age*9.1)+.038*Math.sin(11*a+age*7.3);
  return {crest,radius:1+wave*(.24*crest-.115+curl),
    height:.135+wave*(.10+.28*crest),lip:.16+.30*crest,
    shine:.28+.72*crest,reach:1.04+wave*(.11+.15*crest)};
}
// A single impact opens three opposed pairs of folded pressure petals.
// They unfold away from the captured landing, not the current avatar;
// the coherent wing-like silhouettes replace the old scattered tiny shards.
export function plungePetalBeat(age:number,k:number){
  const local=age-(.038+.026*Math.floor(k/2));
  const u=smooth(local/.34);
  const power=smooth(local/.063)*(1-smooth((local-.145)/.28));
  return {u,power,radius:.52+1.86*u,reach:1.55+1.45*u,
    width:(.38+.52*Math.sin(Math.PI*u*.83)),rise:.36+1.20*Math.sin(Math.PI*u*.92)};
}
export function plungePetals(m:Mesh,e:WindEvent,age:number){
  if(age<0||age>=.53)return;
  const {foot:P}=placement(e);
  for(let k=0;k<6;k++){
    const b=plungePetalBeat(age,k);if(b.power<.004)continue;
    // Opposed sectors give the contact a single recognizable silhouette.
    const theta=.25+Math.floor(k/2)*Math.PI/3+(k%2)*Math.PI;
    const profile=(q:number,w:number):Point=>{
      const a=theta+.19*Math.sin(Math.PI*q)+.07*b.u;
      const envelope=Math.sin(Math.PI*q)**.67;
      const rr=b.radius+b.reach*q,off=w*b.width*envelope;
      const p=P(Math.sin(a)*rr+Math.cos(a)*off,.12,Math.cos(a)*rr-Math.sin(a)*off);
      p[1]+=Math.max(.02,b.rise*(q**.8)*(.78+.22*envelope)-Math.abs(w)*.40*b.rise*envelope);
      return p;
    };
    const alpha=(q:number)=>b.power*(.40+.60*Math.sin(Math.PI*q)**.52)*(1-smooth((q-.82)/.18));
    for(let i=0;i<8;i++){
      const a=i/8,c=(i+1)/8,A=profile(a,0),B=profile(c,0),fa=alpha(a),fb=alpha(c);
      band(m,profile(a,-1),profile(c,-1),B,A,0x3461df,0xa7efff,fa*.23,fb*.23,fb*.83,fa*.83);
      band(m,A,B,profile(c,1),profile(a,1),0x92eaff,0x364cda,fa*.88,fb*.88,fb*.21,fa*.21);
    }
    ray(m,profile(.16,0),profile(.88,0),.032,.006,b.power*.85,b.power*.45,0x4ab7ff,0xeaffff,3.8);
  }
}

// A concave sheet of water-light. The low rim is evaluated in the local
// terrain frame. Its scallops and taller, folded tongues follow different
// radial speeds, so the profile changes as the wave travels and goes flat.
export function plungeColumn(m:Mesh,e:WindEvent,t:number){
  const age=t-e.time;if(age<0||age>=.853)return;
  const {foot:P,point,R}=placement(e);
  const start=smooth(age/.045),strike=1-smooth((age-.055)/.114);
  const wave=smooth((age-.024)/.083)*(1-smooth((age-.23)/.33));
  const lingering=start*(1-smooth((age-.236)/.6));
  const expansion=1-Math.pow(1-clamp((age-.038)/.45),2.72);
  const r=.34+4.49*expansion;
  const C=point(0,.66,.23),S=P(0,.15);
  if(lingering>.003){
    ray(m,point(0,7.8,.47),S,.014,.115,0,lingering,0x667aff,0xc0faff,5.2);
    const columnPower=start*(1-smooth((age-.13)/.37));
    diveBlade(m,point,.15,0,6.4+.55*smooth(age/.13),.71+.30*smooth(age/.19),
      1.65+age*1.6,columnPower,.47);
    plungeFins(m,e,age);
    ray(m,point(0,2.4,.48),point(0,6.6,.47),.023,.008,lingering*.69,0,0x794fff);
    flare(m,point(0,1.84,.50),R,.77,lingering*.72,0x4470ff);
  }
  flare(m,C,R,1.62+strike*.63,strike,0x8dbbff,0xffffee,1.28);
  if(strike>.07)flare(m,C,R,.98,strike*.72,0xffd164,0xfffee7,1.56);
  if(lingering<.005)return;
  const front=(a:number)=>plungeFrontProfile(a,age,wave);
  const path=(a:number,scale:number,h:number)=>{
    const rr=r*front(a).radius*scale;
    return P(Math.sin(a)*rr,h,Math.cos(a)*rr);
  };
  for(let i=0;i<76;i++){
    const a=TAU*i/76+age*.47,b=a+TAU/76;
    const l=front(a),q=front(b),material=plungeWaveMaterial(a,age);
    const fa=wave*l.shine,fb=wave*q.shine;
    const A=path(a,1,l.height),B=path(b,1,q.height);
    const a0=path(a,.44,.096),b0=path(b,.44,.096);
    const shoulderA=path(a,1-l.lip,.13+.25*l.crest*wave),shoulderB=path(b,1-q.lip,.13+.25*q.crest*wave);
    const outerA=path(a,l.reach,.105),outerB=path(b,q.reach,.105);
    // The bevel rolls over and falls back toward the floor. No flat broad
    // polygon from the centre to the outer rim: the world shows through.
    band(m,a0,b0,shoulderB,shoulderA,0x2119ad,0x2864eb,wave*material.inner,wave*material.inner,fa*.42,fa*.42);
    band(m,shoulderA,shoulderB,B,A,0x3c7ef4,0x8feaff,fa*.42,fb*.42,fb*.88,fa*.88);
    band(m,A,B,outerB,outerA,0x6ce1ff,0x4135d5,fa*.82,fb*.82,0,0);
    if(l.crest>.018||q.crest>.018)ray(m,A,B,.025+.035*l.crest,.025+.035*q.crest,fa*.83,fb*.83,0x4168ff,0xeaffff,4.2);
    // A very clear core, still adhering to the actual ground.
    band(m,path(a,.18,.09),path(b,.18,.09),b0,a0,0x5c71ed,0x673dfe,wave*.055,wave*.055,wave*.13,wave*.13);
  }
  // Coherent internal streamlets bend around each lobe, then outrun it.
  // They replace the old discontinuous near-circular seams rather than
  // layering a second hit. Width, bend and tail are independently tapered.
  for(let k=0;k<4;k++){
    const u=smooth((age-.075-.018*k)/.41);
    const power=lingering*smooth((age-.045-.018*k)/.09)*(1-smooth((age-.29)/.48));
    if(power<.004)continue;
    const center=k*TAU/4+.21+age*.68;
    const curve=(s:number,w=0)=>{
      const a=center+(s-.5)*(.82+.49*u)+.25*Math.sin(s*Math.PI)*(k%2?1:-1);
      const spread=.39+.56*s+.28*u;
      return path(a,spread+w*(.15+.09*u)*Math.sin(s*Math.PI),.12+.09*Math.sin(s*Math.PI));
    };
    const mask=(s:number)=>power*Math.sin(s*Math.PI)**.62;
    for(let i=0;i<16;i++){
      const a=i/16,b=(i+1)/16,fa=mask(a),fb=mask(b),A=curve(a),B=curve(b);
      band(m,curve(a,-1),curve(b,-1),B,A,0x2545d4,0x7ad8ff,0,0,fb*.78,fa*.78);
      band(m,A,B,curve(b,.76),curve(a,.76),0xaafaff,0x385bf2,fa*.68,fb*.68,0,0);
      ray(m,A,B,.022,.024,fa*.78,fb*.78,0x4c80ff,0xe6ffff,3.8);
    }
  }
  plungePetals(m,e,age);
}

// Each recalled blade has a genuine travelling pose with a tangent-aligned
// point and a visible hilt. The sword itself precedes the residual ribbon.
export function recallSwordPath(e:WindEvent,s:number,edge=0):Point{
  const k=clamp(e.variant??1,0,2);
  const goal=e.target??[e.x+Math.sin(e.angle)*3,e.y,e.z+Math.cos(e.angle)*3];
  const twist=(1.74+.84*k)*s+k*2.08;
  const d=smooth(s),rise=Math.sin(s*Math.PI),coil=(1.0+.27*k)*rise;
  const offset=.27*(1-s)+edge*rise;
  return [
    e.x+(goal[0]-e.x)*d+Math.sin(twist)*(coil+offset),
    e.y+(goal[1]-e.y)*d+.57+1.23*(1-s)+(1.4+.42*k)*rise+.14*edge,
    e.z+(goal[2]-e.z)*d+Math.cos(twist)*(coil+offset)
  ];
}
export function recallSwordPose(e:WindEvent,age:number){
  const k=clamp(e.variant??1,0,2);
  const head=smooth(age/.29);
  const p=recallSwordPath(e,head),a=recallSwordPath(e,Math.max(0,head-.012)),b=recallSwordPath(e,Math.min(1,head+.012));
  const d:Point=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],len=Math.hypot(...d)||1;
  const f:Point=[d[0]/len,d[1]/len,d[2]/len];
  const rl=Math.hypot(f[0],f[2]);
  const R:Point=rl>.00001?[f[2]/rl,0,-f[0]/rl]:[1,0,0];
  const U:Point=[f[1]*R[2]-f[2]*R[1],f[2]*R[0]-f[0]*R[2],f[0]*R[1]-f[1]*R[0]];
  const spin=k*.88+age*7;
  const right:Point=R.map((n,i)=>n*Math.cos(spin)+U[i]*Math.sin(spin)) as Point;
  const up:Point=U.map((n,i)=>n*Math.cos(spin)-R[i]*Math.sin(spin)) as Point;
  const scale=smooth(age/.037)*(1-smooth((age-.19)/.145));
  return {p,f,right,up,scale,head};
}
function recallFlyingSword(m:Mesh,e:WindEvent,age:number){
  const k=clamp(e.variant??1,0,2),c=shadowColors[k],white=core[k],dark=mix(c,0x141568,.56);
  const {p,f,right,up,scale}=recallSwordPose(e,age);
  if(scale<.008)return;
  const length=(2.25+k*.16)*(.71+.29*scale),w=(.19+.03*k)*scale;
  const P=(d:number,x:number,h=0):Point=>p.map((n,i)=>n+f[i]*d+right[i]*x+up[i]*h) as Point;
  const tip=P(.40,0),guard=P(-length*.72,0),hilt=P(-length,0);
  for(const s of [-1,1]){
    const shoulder=P(-.18,s*w),heel=P(-length*.68,s*w*.68);
    for(const z of [-1,1]){
      const ridge=P(-length*.30,0,.136*z*scale);
      m.vertex(tip,white,scale);m.vertex(shoulder,c,scale*.86);m.vertex(ridge,dark,scale*.71);
      m.vertex(ridge,dark,scale*.7);m.vertex(shoulder,white,scale*.80);m.vertex(heel,c,scale*.72);
      m.vertex(ridge,dark,scale*.71);m.vertex(heel,white,scale*.72);m.vertex(guard,c,scale*.83);
    }
    ray(m,tip,shoulder,.012,.033*scale,scale,scale*.9,c,white,4);
    ray(m,shoulder,heel,.033*scale,.024,scale,scale,c,white,4);
    ray(m,guard,P(-length*.67,s*.48*scale),.054,.012,scale,scale*.76,c,white,4);
  }
  ray(m,tip,guard,.025,.030*scale,scale,scale,c,white,3);
  ray(m,guard,hilt,.044,.019,scale,scale*.5,c,white,3);
}
// The actual recall event captures its original sword pose before the
// gameplay echo is consumed. Hold that pose until its staggered departure,
// then lift it into the travelling blade rather than switching it off.
export function recallDepartureBeat(age:number){
  const blend=smooth(age/.088);
  return {opacity:1-blend,lift:.39*smooth(age/.12),lean:.26*smooth(age/.088)};
}
export function recallShadow(m:Mesh,e:WindEvent,t:number){
  const k=clamp(e.variant??1,0,2);
  const age=t-e.time-k*.044;
  if(e.shadowOrigin&&t>=e.time&&age<.088){
    const cue=recallDepartureBeat(age);
    const source={...e,kind:'shadow' as const,time:e.shadowOrigin.time,angle:e.shadowOrigin.angle};
    const heading=Math.atan2((e.target?.[0]??e.x)-e.x,(e.target?.[2]??e.z)-e.z);
    shadowSword(m,source,Math.min(t,source.time+8.999),undefined,{...cue,heading});
  }
  if(age<0||age>=.59)return;
  const c=shadowColors[k],white=core[k],path=(s:number,edge:number)=>recallSwordPath(e,s,edge);
  const head=smooth(age/.29),tail=smooth((age-.11)/.34);
  const fade=smooth(age/.041)*(1-smooth((age-.274)/.22));
  if(fade<.003)return;
  for(let i=0;i<20;i++){
    const a=tail+(head-tail)*i/20,b=tail+(head-tail)*(i+1)/20;
    const scale=fade*(i+1)/20;
    const A=path(a,0),B=path(b,0);
    band(m,path(a,-.42),path(b,-.42),B,A,c,white,0,0,scale*.86,scale*.86);
    ray(m,A,B,.061,.071,scale,scale,c,white);
  }
  recallFlyingSword(m,e,age);
  const pos=path(head,0);
  flare(m,pos,[Math.cos(e.angle),0,-Math.sin(e.angle)],.76,fade,c,white);
}

// The returned energy unfurls above the impact point in one to three
// tilted pressure ribbons. Each ring opens on its own beat and tears away;
// the original ground crest still handles the outward surface wave.
export function recallVortexBeat(n:number,k:number,age:number){
  const a=age-.035-.048*k;
  const u=clamp(a/.46);
  const power=smooth(a/.062)*(1-smooth((a-.13)/.33));
  const radius=(.48+(2.18+.28*n+.26*k)*(1-(1-u)**2.1));
  const h=.63+.42*k+.67*smooth(a/.21);
  const rotation=(k%2?1:-1)*(.24+1.62*u)+k*TAU/Math.max(1,n);
  return {power,radius,h,rotation,u};
}
// The returned blade wake is one travelling pressure crest, with a
// tapered leading lip and a retreating tail. It now completes a broad
// tilted loop before peeling off instead of fading a rigid opaque ribbon.
// Timing and count are still controlled solely by the actual recall event.
export function recallRibbonProfile(q:number,u:number,k:number){
  const progress=clamp(q),travel=clamp(u);
  const phase=smooth(travel/.27),head=.22+.78*phase;
  const tail=.62*smooth((travel-.32)/.68);
  const moving=smooth((head-progress+.08)/.20)*smooth((progress-tail+.09)/.23);
  const envelope=Math.sin(Math.PI*progress)**.68;
  const crest=clamp((progress-tail)/Math.max(.09,head-tail));
  const shoulder=smooth(crest/.35)*(1-smooth((crest-.72)/.28));
  return {mask:moving*envelope,width:(.31+.69*shoulder)*envelope*(1-.38*travel),
    tilt:.36+.39*phase+(.14*k),lip:.29+.71*shoulder};
}
function recallVortex(m:Mesh,e:WindEvent,age:number,n:number){
  const {foot:P}=placement(e);
  for(let k=0;k<n;k++){
    const {power,radius,h,rotation,u}=recallVortexBeat(n,k,age);
    if(power<.004)continue;
    const sign=k%2?-1:1;
    const path=(q:number,w:number):Point=>{
      const profile=recallRibbonProfile(q,u,k);
      const a=rotation+sign*(q-.5)*TAU*(.69+.20*smooth(u/.55));
      const r=radius*(.86+.14*Math.cos(a+.39*k))+w*.62*profile.width;
      const vertical=profile.tilt*Math.sin(a+.8*k)+.20*Math.sin(q*TAU);
      const y=h+vertical+w*.71*profile.width;
      return P(r*Math.sin(a),y,r*Math.cos(a));
    };
    const tint=mix(shadowColors[k],0x40b8ff,.71);
    const mask=(q:number)=>power*recallRibbonProfile(q,u,k).mask;
    for(let i=0;i<38;i++){
      const a=i/38,b=(i+1)/38,fa=mask(a),fb=mask(b);
      if(fa+fb<.004)continue;
      const A=path(a,0),B=path(b,0);
      const pa=recallRibbonProfile(a,u,k),pb=recallRibbonProfile(b,u,k);
      // A broad, soft base and narrower pressure bevel; the bevel travels
      // along the same broken loop instead of floating as an extra object.
      const I=path(a,-.42),J=path(b,-.42);
      band(m,path(a,-1.34),path(b,-1.34),J,I,0x3461df,tint,0,0,fb*.51,fa*.51);
      band(m,I,J,B,A,tint,0xa0eaff,fa*.51,fb*.51,fb*.84,fa*.84);
      band(m,A,B,path(b,.62),path(a,.62),0xe0ffff,tint,fa*.79,fb*.79,0,0);
      ray(m,A,B,.011+.023*pa.lip,.011+.023*pb.lip,fa*pa.lip,fb*pb.lip,tint,0xf5ffff,3.8);
    }
  }
}

export function recallCrest(m:Mesh,e:WindEvent,t:number){
  const n=clamp(e.variant??1,1,3);
  const age=t-e.time-.24-.038*(n-1);
  if(age<0||age>=.624)return;
  const {foot:P,R,point}=placement(e);
  const wave=smooth(age/.061)*(1-smooth((age-.128)/.38));
  const size=1-Math.pow(1-clamp(age/.51),2.39);
  const color=mix(0x244eff,0x208dea,n/3);
  const O=point(0,.61,.12);
  flare(m,O,R,1.58+.40*n,wave,color,0xeaffff,1.47);
  recallVortex(m,e,age,n);
  for(let k=0;k<n;k++){
    const r=(2.76+n*.37+.71*k)*size;
    for(let i=0;i<34;i++){
      const path=(q:number)=>{
        const a=q*TAU*(.56+.12*k)+age*2.23+TAU*k/n;
        const h=.125+.19*Math.sin(q*Math.PI)*wave;
        return P(r*Math.sin(a),h,r*Math.cos(a));
      };
      const a=i/34,f=wave*Math.sin(a*Math.PI)**.49;
      ray(m,path(a),path((i+1)/34),.043,.044,f,f,shadowColors[k],core[k],4.35);
    }
    const a=TAU*(k+.28)/n;
    const light=point(.53*Math.sin(a),.22,.42+.53*Math.cos(a));
    const top=point(1.38*Math.sin(a),1.2+size*(2.14+.93*k),.42+1.38*Math.cos(a));
    ray(m,light,top,.119,.018,wave,0,shadowColors[k],core[k],4);
  }
}

// Preview the pull only on reachable, living echoes during the committed
// dive. It changes no event and never moves or consumes a sword.
export type RecallCharge={age:number;x:number;z:number};
export function recallChargeBeat(e:WindEvent,t:number,c?:RecallCharge){
  const age=t-e.time;
  if(e.kind!=='shadow'||!c||c.age<0||age<0||age>=9)return {power:0,head:0,tail:0};
  const dist=Math.hypot(e.x-c.x,e.z-c.z);
  const local=c.age-.045-.018*clamp(e.variant??0,0,2);
  const head=smooth(local/.245),tail=Math.max(0,head-.46);
  const power=smooth(local/.085)*(1-smooth((local-.31)/.22))*
    (1-smooth((dist-8.8)/.7))*(1-smooth((age-8.7)/.3));
  return {power,head,tail};
}
// Two swept fins give the Seal's sword a recognisable winged crown. The
// same narrow profile is drawn on the falling blade and on its idle echo.
export function sealGuardProfile(u:number){
  const t=clamp(u),wave=Math.sin(Math.PI*t);
  return {x:.86*t,y:.44*t*t-.22*wave,depth:.11*wave,width:.13*wave*(1-.38*t)};
}
function sealWingGuard(m:Mesh,P:(x:number,y:number,d?:number)=>Point,h:number,f:number){
  if(f<.004)return;
  for(const side of [-1,1]){
    const path=(u:number,w:number)=>{
      const p=sealGuardProfile(u);
      return P(side*p.x,h+p.y+p.width*w,p.depth*(1-w*.38));
    };
    for(let i=0;i<8;i++){
      const a=i/8,b=(i+1)/8,A=path(a,0),B=path(b,0);
      const opacity=f*(1-.38*b);
      band(m,path(a,-1),path(b,-1),B,A,0x7656c4,0xbda6ff,opacity*.20,opacity*.20,opacity*.75,opacity*.75);
      band(m,A,B,path(b,1),path(a,1),0xbda6ff,0xd7e9ff,opacity*.73,opacity*.73,opacity*.35,opacity*.35);
      ray(m,A,B,.020*(1-.7*a),.020*(1-.7*b),f*(1-.33*a),opacity,0x8c7eff,0xecfaff,3.2);
    }
    const root=path(.18,-1),tip=path(.88,-1);
    ray(m,root,tip,.010,.003,f*.44,f*.18,0x5577ef,0xe6eaff,2.4);
  }
}
// Same winged blade during descent and the first quarter-second after
// contact. Interpolate the actual silhouette and material, not two
// independently appearing swords at different angles or heights.
export function sealEchoPose(age:number){
  const settle=smooth(age/.26);
  return {settle,angle:mixPoint(.76,.63+.36*age,settle),hover:(.13+.067*Math.sin(age*3.1))*settle};
}
function sealBladeBody(m:Mesh,L:(x:number,y:number,d?:number)=>Point,R:Point,opacity:number,rest:number,scale:number,fall:number,idlePulse=1){
  if(opacity<.002)return;
  const n=(a:number,b:number)=>mixPoint(a,b,rest);
  const c=(a:number,b:number)=>mix(a,b,rest);
  const light=shadowColors[0],mid=mix(light,0x171346,.53),hot=core[0];
  const h=n(3*scale,2.63),T=L(0,n(0,.045)),G=L(0,h),H=L(0,h+n(.48,.63));
  for(const s of [-1,1]){
    const A=L(s*n(.22*scale,.17),n(.72,.84)),B=L(s*n(.15*scale,.17*.73),h-n(.19,.06));
    for(const z of [-1,1]){
      const ridge=L(0,n(1.42,1.24),z*n(.12,.104));
      m.vertex(T,c(0xe9efff,hot),opacity*n(1,.76));m.vertex(A,c(0x765dff,light),opacity*n(.84,.68));m.vertex(ridge,c(0x3833c7,mid),opacity*n(.8,.61));
      m.vertex(ridge,c(0x3335b6,mid),opacity*n(.8,.61));m.vertex(A,c(0xaa9bff,light),opacity*n(.75,.68));m.vertex(B,c(0x5d56ff,hot),opacity*n(.9,.51));
      m.vertex(ridge,c(0x4d47e7,mid),opacity*n(.78,.61));m.vertex(B,c(0xe6e1ff,hot),opacity*n(.87,.51));m.vertex(G,c(0x9265ff,mid),opacity*n(.6,.36));
      const edge=opacity*(z===-1?1:rest);
      if(edge>.002){
        ray(m,T,A,.017,n(.041,.031),edge,edge,c(0x9071ff,light),c(0xffffff,hot),n(4,3.5));
        ray(m,A,B,n(.041,.028),n(.025,.021),edge,edge,c(0x7874ff,light),c(0xe7eeff,hot),n(4,3.5));
      }
    }
  }
  sealWingGuard(m,L,h,opacity);
  ray(m,T,G,n(.022,.019),n(.035,.022),opacity*n(1,.75),opacity*n(1,.56),c(0x6959ff,light),c(0xf1edff,hot),n(3,3.5));
  ray(m,G,H,n(.055,.038),n(.018,.019),opacity*n(.7,1),opacity,c(0xa990ff,light),c(0xffffff,hot),n(4,3.5));
  const center=L(0,h+n(0,.04),n(0,-.11));
  flare(m,center,R,n(.47+.70*fall,.36),opacity*n(1,idlePulse),c(0xa988ff,light),c(0xffffff,hot),n(1.3,1));
}
// Idle sword echoes are thinner and dimmer than actively cast blades.
// Each has a different guard, silhouette, core colour and ground seal.
export function shadowSword(m:Mesh,e:WindEvent,t:number,charge?:RecallCharge,departure?:{opacity:number;lift:number;lean:number;heading:number}){
  const age=t-e.time;if(age<0||age>=9)return;
  const variant=clamp(e.variant??0,0,2);
  const light=shadowColors[variant],mid=mix(light,0x171346,.53),hot=core[variant];
  const {point:P,foot:ground}=placement(e);
  const fade=smooth(age/.18)*(1-smooth((age-7.9)/1.1));
  const pull=recallChargeBeat(e,t,charge);
  const f=fade*(.67+.33*(1-smooth((age-.29)/.58)))* (1+.25*pull.power)*(departure?.opacity??1);
  const arrival=variant===0&&age<.26?sealEchoPose(age):undefined;
  const a=arrival?.angle??(age*.36+.63+.23*variant);
  const sa=Math.sin(a),ca=Math.cos(a);
  const hover=arrival?.hover??(.13+.067*Math.sin(age*3.1));
  const X=(x:number,y:number,d=0):Point=>{
    const v=P(x*ca+d*sa,hover+y,d*ca-x*sa);
    if(departure){
      const offset=(1.5-y)*departure.lean;
      v[0]+=Math.sin(departure.heading)*offset;v[1]+=departure.lift;
      v[2]+=Math.cos(departure.heading)*offset;
    }
    return v;
  };
  const w=[.17,.146,.204][variant],ht=[2.92,3.17,2.84][variant];
  if(arrival){
    const opacity=mixPoint(departure?.opacity??1,f,arrival.settle);
    const {R}=placement(e);
    sealBladeBody(m,X,[mixPoint(R[0],ca,arrival.settle),0,mixPoint(R[2],-sa,arrival.settle)],opacity,arrival.settle,1,1,.71+.28*Math.sin(age*6));
  }else{
  const T=X(0,.045),H=X(0,ht-.29),C=X(0,ht+.34);
  for(const s of [-1,1]){
    const A=X(s*w,.84),B=X(s*w*.73,ht-.35);
    for(const z of [-1,1]){
      const ridge=X(0,1.24,.104*z);
      m.vertex(T,hot,.76*f);m.vertex(A,light,.68*f);m.vertex(ridge,mid,.61*f);
      m.vertex(ridge,mid,.61*f);m.vertex(A,light,.68*f);m.vertex(B,hot,.51*f);
      m.vertex(ridge,mid,.61*f);m.vertex(B,hot,.51*f);m.vertex(H,mid,.36*f);
      ray(m,T,A,.017,.031,f,f,light,hot);
      ray(m,A,B,.028,.021,f,f,light,hot);
    }
    if(variant!==0){
      const Q=X(s*(.55-.08*variant),ht-.20-.17*(variant-1));
      ray(m,H,Q,.068,.012,f,f,light,hot);
      ray(m,Q,X(s*.12,ht-.56),.021,.009,f*.87,f*.55,light,hot);
    }
  }
  if(variant===0)sealWingGuard(m,X,ht-.29,f);
  ray(m,T,H,.019,.022,f*.75,f*.56,light,hot);
  ray(m,H,C,.038,.019,f,f,light,hot);
  const highlight=X(0,ht-.25,-.11);
  flare(m,highlight,[ca,0,-sa],.36,f*(.71+.28*Math.sin(age*6)),light,hot);
  }
  if(pull.power>.004){
    // Fine rotating ribbons run from each blade's own tip to its guard.
    // The bright front accelerates up the blade, while its tail tapers.
    for(const side of [-1,1]){
      const P=(u:number):Point=>{
        const angle=side*Math.PI*.5 + u*2.7;
        const radius=.25+.12*Math.sin(Math.PI*u);
        return X(radius*Math.sin(angle),.10+(ht+.24)*u,radius*Math.cos(angle));
      };
      for(let j=0;j<14;j++){
        const a=pull.tail+(pull.head-pull.tail)*j/14,b=pull.tail+(pull.head-pull.tail)*(j+1)/14;
        ray(m,P(a),P(b),.020+.018*j/14,.023+.018*(j+1)/14,
          pull.power*j/14,pull.power*(j+1)/14,light,hot,4.4);
      }
    }
    const U=X(0,.1+(ht+.24)*pull.head);
    flare(m,U,[ca,0,-sa],.36+.19*pull.head,pull.power*.78,light,hot,1.08);
  }
  const sides=[3,4,6][variant];
  for(let j=0;j<sides;j++){
    const A=(q:number,k:number)=>ground(Math.cos(q*TAU/sides+age*.24)*k,.119,Math.sin(q*TAU/sides+age*.24)*k);
    ray(m,A(j,.89),A(j+1,.89),.044,.047,f,f,light,hot,4);
    if(j%2===0)ray(m,A(j,.62),A(j+1,.62),.017,.017,.53*f,.45*f,light,hot);
  }
}

// The seal is made by a real-looking spectral blade descending to the
// captured target. Its tip meets the floor exactly at the skill's impact,
// then the persistent sword echo takes over. No actor-space parenting.
export function sealDescent(age:number){
  const reveal=smooth((age-.085)/.13);
  const fall=smooth((age-.265)/.365);
  const tip=(1-fall*fall)*5.8;
  const glow=reveal*(1-smooth((age-.603)/.048));
  return {tip,glow,fall,reveal};
}
export function incomingSealBlade(m:Mesh,e:WindEvent,t:number,landed=false){
  const age=t-e.time;
  if(age<.085||age>=.651)return;
  const {tip,glow,fall,reveal}=sealDescent(age);
  if(glow<.002)return;
  const {point:P,R}=placement(e);
  const angle=.76+1.08*(1-fall),ca=Math.cos(angle),sa=Math.sin(angle);
  const L=(x:number,y:number,d=0)=>P(x*ca+d*sa,tip+y,d*ca-x*sa);
  const scale=.8+.2*reveal,h=3.0*scale;
  // The committed shadow owns the new body on the very frame of impact.
  // Keep the old descent rays' authored fade, without a dark body gap.
  if(!landed)sealBladeBody(m,L,R,reveal,0,scale,fall);
  // A pair of lengthening trails makes the drop readable from near and far.
  const trail=glow*smooth((age-.32)/.10);
  ray(m,L(0,.14),L(0,h+3.1*fall),.17,.003,trail,0,0x7d69ff,0xf1eaff,6);
  for(const side of [-1,1]){
    const p=L(side*.29,h*.52),q=L(side*.68,h+2.25*fall);
    ray(m,p,q,.041,.001,trail*.65,0,0x5298ff,0xd1e8ff,4);
  }
}
