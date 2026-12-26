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
    // Adjacent strips share five exact cross-section points. Keep only
    // the previous knot rather than reconstructing each vertex repeatedly.
    // The emit order, opacity thresholds and geometry are identical.
    const sample=(u:number)=>({left:profile(u,-1),leftRidge:profile(u,-.54),
      center:profile(u,0),rightRidge:profile(u,.54),right:profile(u,1),alpha:f(u)});
    let a=sample(0);
    for(let i=1;i<=18;i++){
      const b=sample(i/18),fa=a.alpha,fb=b.alpha;
      band(m,a.left,b.left,b.center,a.center,k?0x4d83ff:0x3371f6,0xc3fbff,0,0,fb*.68,fa*.68);
      ray(m,a.leftRidge,b.leftRidge,.019,.008,fa*.52,fb*.52,0x569bff,0xeaffff,3);
      band(m,a.right,b.right,b.center,a.center,k?0x4d83ff:0x3371f6,0xc3fbff,0,0,fb*.68,fa*.68);
      ray(m,a.rightRidge,b.rightRidge,.019,.008,fa*.52,fb*.52,0x569bff,0xeaffff,3);
      a=b;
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

// An airborne ribbon is broadest through its swept belly and tapers into
// a fine leading edge. Twist the translucent interior in depth: the bright
// cutting ridge and its curved surface remain one continuous, finite wake.
export function plungeChargeRibbon(s:number,turn:number){
  const u=clamp(s),t=clamp(turn),belly=Math.sin(Math.PI*u)**.70;
  return {width:(.065+.67*belly)*(.88+.12*t),roll:(.18+.31*t)*Math.sin(Math.PI*u)*(.4+.6*u),
    ridge:.012+.025*belly,light:.58+.42*smooth((u-.23)/.57)};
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
  // The airborne pressure gathers in two sloped, tapered wings, then
  // compresses across the cutting axis as the needle forms. They are
  // anchored to the cast, not dragged along with the descending hero.
  for(let k=0;k<2;k++){
    const side=k===0?1:-1,bank=side*(.42+.26*turn),bc=Math.cos(bank),bs=Math.sin(bank);
    const squeeze=1-.26*fall;
    const sample=(s:number)=>{
      const phi=s*(k?2.48:3.06)+TAU*turn+k*Math.PI;
      const profile=plungeChargeRibbon(s,turn),cp=Math.cos(phi),sp=Math.sin(phi);
      const taper=.58+.42*s;
      const path=(w:number):Point=>{
        const r=(.89+.31*turn+w*profile.width)*taper;
        const x=r*cp*squeeze,y=r*sp;
        const d=reach*turn*.67+(s-.5)*.49+(k-.5)*.68+w*profile.roll;
        return P(x,.92+y*bc-.23*fall,d+y*bs);
      };
      return {inner:path(-1),center:path(0),ridge:profile.ridge,light:profile.light,alpha:f*Math.sin(s*Math.PI)**.62};
    };
    let a=sample(0);
    for(let i=1;i<=27;i++){
      const b=sample(i/27),alpha=a.alpha;
      // Preserve the original material weighting and draw order. Share
      // the two cross section vertices at neighboring ribbon segments.
      band(m,a.inner,b.inner,b.center,a.center,0x3451dd,0x90efff,0,0,.88*alpha*b.light,.88*alpha*a.light);
      ray(m,a.center,b.center,a.ridge,b.ridge,alpha,alpha,0x5591ff,0xf2fbff,3.8);
      a=b;
    }
  }
  const needle=plungeNeedleBeat(age,e.target?e.target[1]-e.y:-1.14);
  const finish=P(0,needle.bottom,reach),top=needle.bottom+needle.length;
  // A small luminous cutting tip leads the finite taper.
  ray(m,P(0,top,reach),finish,.008,needle.tip,0,needle.power,0x57aeff,0xf5ffff,4.7);
  diveBlade(m,P,needle.bottom,reach,needle.length,.30+.23*fall,
    .45+turn*1.65,needle.power*.95);
  if(needle.power>.02)flare(m,finish,R,.22+.30*fall,needle.power*.70,0x68b4ff,0xf7ffff,.76);
  // A tighter elongated gleam yields to the descending needle; the
  // contact flash and its large impact column remain separate.
  flare(m,P(.17,1.60,.53*reach),R,.60-.14*fall,f,0x7bafff,0xf3ffff,.55);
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
    const sample=(u:number)=>({left:V(u,-1),center:V(u,0),right:V(u,1),
      alpha:b.energy*(.66+.34*Math.sin(Math.PI*u))});
    let a=sample(0);
    for(let i=1;i<=16;i++){
      const v=sample(i/16),A=a.center,B=v.center,fa=a.alpha,fb=v.alpha;
      band(m,a.left,v.left,B,A,0x3784ef,0xbefcff,fa*.26,fb*.26,fb*.88,fa*.88);
      band(m,A,B,v.right,a.right,0x92eaff,0x3064ef,fa*.85,fb*.85,fb*.40,fa*.40);
      ray(m,A,B,.025,.014,fa*.84,fb*.77,0x4ab8ff,0xeaffff,3);
      a=v;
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
      const envelope=clamp(Math.min(q/.40,(1-q)/.60));
      const rr=b.radius+b.reach*q,off=w*b.width*.83*envelope;
      const p=P(Math.sin(a)*rr+Math.cos(a)*off,.12,Math.cos(a)*rr-Math.sin(a)*off);
      p[1]+=Math.max(.02,b.rise*(q**.8)*(.78+.22*envelope)-Math.abs(w)*.40*b.rise*envelope);
      return p;
    };
    const alpha=(q:number)=>b.power*(.40+.60*Math.sin(Math.PI*q)**.52)*(1-smooth((q-.82)/.18));
    const sample=(u:number)=>({left:profile(u,-1),center:profile(u,0),right:profile(u,1),alpha:alpha(u)});
    let a=sample(0);
    for(let i=1;i<=8;i++){
      const c=sample(i/8),A=a.center,B=c.center,fa=a.alpha,fb=c.alpha;
      band(m,a.left,c.left,B,A,0x3461df,0x64eaff,fa*.08,fb*.08,fb*.69,fa*.69);
      band(m,A,B,c.right,a.right,0xc0fbff,0x365dda,fa*.75,fb*.75,fb*.08,fa*.08);
      a=c;
    }
    ray(m,profile(.16,0),profile(.88,0),.032,.006,b.power*.85,b.power*.45,0x4ab7ff,0xeaffff,3.8);
  }
}

// A concave sheet of water-light. The low rim is evaluated in the local
// terrain frame. Its scallops and taller, folded tongues follow different
// radial speeds, so the profile changes as the wave travels and goes flat.
// Finite impact wakes, evaluated at the captured contact instead of the
// avatar. A brisk early acceleration is followed by a slower fade.
export function plungeStreakBeat(age:number,k:number){
  const local=age-(.032+.012*(k%3));
  const u=clamp(local/.37),travel=1-(1-u)**2.1;
  const power=smooth(local/.053)*(1-smooth((local-.145)/.235))*(.82+.18*(k%2));
  return {u,power,head:.42+(5.30+.24*(k%3))*travel,
    length:(.67+1.69*Math.sin(Math.PI*u*.76))*(.90+.10*(k%2)),
    rise:.16+.84*travel,width:.10+.14*Math.sin(Math.PI*u)};
}

// A compressed white-violet flash breaks across the landing point.
// This replaces the old small golden star with the broad horizontal
// contact and thin vertical spine visible at the reference's impact.
// Four rays and eight tiny bevel triangles use the same vertex budget.
export function plungeContactBeat(age:number){
  const strike=1-smooth((age-.055)/.114),u=smooth(age/.145);
  return {power:strike>.07?strike*.88:0,span:2.20+2.0*u,rise:.82+1.30*u,fall:.41+.11*u};
}
export function plungeContact(m:Mesh,e:WindEvent,age:number){
  if(age<0||age>=.18)return;
  const {point:P}=placement(e),b=plungeContactBeat(age);
  if(b.power<.005)return;
  const C=P(0,.66,.23),f=b.power;
  for(const s of [-1,1]){
    const A=P(s*b.span,.66+.07*s,.23+s*.14),B=P(0,.66+(s>0?b.rise:-b.fall),.23);
    ray(m,C,A,.048,.001,f,0,0x956bff,0xfff6ff,5.0);
    ray(m,C,B,.032,.001,f,0,0x697cff,0xeafaff,4.7);
    for(const j of [-1,1]){
      const a=P(s*b.span*.46,.66+.045*s,.23+s*.06),
        c=P(s*.14,.66+j*.11,.23),v=P(0,.66+j*(j>0?b.rise:b.fall)*.44,.23);
      m.vertex(C,0xfff9ff,f);m.vertex(a,0xc0adff,f*.12);m.vertex(c,0xf2eeff,f*.76);
      m.vertex(C,0xf8faff,f);m.vertex(v,0x9acaee,f*.12);m.vertex(c,0xededff,f*.77);
    }
  }
}
export function plungeColumn(m:Mesh,e:WindEvent,t:number){
  const age=t-e.time;if(age<0||age>=.853)return;
  const {foot:P,point,R}=placement(e);
  const start=smooth(age/.045),strike=1-smooth((age-.055)/.114);
  const wave=smooth((age-.018)/.064)*(1-smooth((age-.18)/.29));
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
  plungeContact(m,e,age);
  // The travelling low crest at the contact is a cyan pressure edge,
  // not a broad opaque white floor. Build one cached cross-section per
  // knot, shared by every bevel strip, and stop submitting invisible
  // floor triangles while the vertical column and detached streaks fade.
  if(wave>.003){
    const sample=(a:number)=>{
      const f=plungeFrontProfile(a,age,wave),material=plungeWaveMaterial(a,age);
      const rr=r*f.radius,sa=Math.sin(a),ca=Math.cos(a);
      const at=(scale:number,h:number)=>P(sa*rr*scale,h,ca*rr*scale);
      const alpha=wave*f.shine;
      return {inner:at(.18,.09),base:at(.44,.096),shoulder:at(1-f.lip,.13+.25*f.crest*wave),
        rim:at(1,f.height),outer:at(f.reach,.105),alpha,material,crest:f.crest};
    };
    const count=56;
    let a=sample(age*.47);
    for(let i=1;i<=count;i++){
      const b=sample(TAU*i/count+age*.47),fa=a.alpha,fb=b.alpha;
      const ma=a.material,mb=b.material;
      // Darker translucent shoulder supports the concentrated turquoise
      // crest, with cyan-white pulses on the four advancing lobes.
      band(m,a.base,b.base,b.shoulder,a.shoulder,0x2119ad,0x2864eb,wave*ma.inner,wave*mb.inner,fb*.26,fa*.26);
      band(m,a.shoulder,b.shoulder,b.rim,a.rim,0x2764e9,0x64efff,fa*.26,fb*.26,fb*mb.outer,fa*ma.outer);
      band(m,a.rim,b.rim,b.outer,a.outer,0x3cdfff,0x4135d5,fa*ma.outer,fb*mb.outer,0,0);
      if(a.crest>.018||b.crest>.018)ray(m,a.rim,b.rim,.018+ma.seamWidth,.018+mb.seamWidth,
        fa*ma.seam,fb*mb.seam,0x3ad6ff,0xdafbff,4.2);
      band(m,a.inner,b.inner,b.base,a.base,0x5664ef,0x5639e1,wave*ma.core*.44,wave*mb.core*.44,wave*.10,wave*.10);
      a=b;
    }
  }
  // Six thin pressure strokes break free from the contact and outrun the
  // slower floor wave. Their heads travel outward, while a taper and slight
  // upward bend leave a finite, curved wake; the center stays readable.
  for(let k=0;k<6;k++){
    const beat=plungeStreakBeat(age,k);
    if(beat.power<.004)continue;
    const center=k*TAU/6+.19+(k%2?.13:-.09);
    const curve=(s:number,w=0)=>{
      const a=center+(k%2?1:-1)*(.17+.16*beat.u)*s*s;
      const rr=Math.max(.08,beat.head-beat.length*(1-s));
      const off=w*beat.width*Math.sin(Math.PI*s)**.7;
      return P(Math.sin(a)*rr+Math.cos(a)*off,
        .12+beat.rise*(.18+.82*s*s),Math.cos(a)*rr-Math.sin(a)*off);
    };
    const mask=(s:number)=>beat.power*Math.sin(Math.PI*s)**.57*(.37+.63*s);
    const sample=(u:number)=>({left:curve(u,-1),center:curve(u),right:curve(u,1),
      alpha:mask(u),ridge:.020+.035*Math.sin(Math.PI*u)});
    let a=sample(0);
    for(let i=1;i<=8;i++){
      const b=sample(i/8),A=a.center,B=b.center,fa=a.alpha,fb=b.alpha;
      band(m,a.left,b.left,B,A,0x354bdb,0xa0e8ff,0,0,fb*.68,fa*.68);
      band(m,A,B,b.right,a.right,0xc7faff,0x496dde,fa*.80,fb*.80,0,0);
      ray(m,A,B,a.ridge,b.ridge,fa,fb,0x548eff,0xf5ffff,3.8);
      a=b;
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
// A pressure wake uses the tangent of the actual returning blade path,
// rather than a fixed world offset. Each variant keeps its own twist and
// palette, while the moving tail tapers out instead of leaving a cut edge.
export function recallWakeSection(e:WindEvent,age:number,q:number){
  const k=clamp(e.variant??1,0,2),u=clamp(q);
  const head=smooth(age/.29),tail=smooth((age-.11)/.34);
  const s=tail+(head-tail)*u,p=recallSwordPath(e,s);
  const a=recallSwordPath(e,Math.max(0,s-.009)),b=recallSwordPath(e,Math.min(1,s+.009));
  const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2];
  const len=Math.hypot(dx,dy,dz)||1,h=Math.hypot(dx,dz);
  const f:Point=[dx/len,dy/len,dz/len];
  const R:Point=h>.00001?[dz/h,0,-dx/h]:[1,0,0];
  const U:Point=[f[1]*R[2]-f[2]*R[1],f[2]*R[0]-f[0]*R[2],f[0]*R[1]-f[1]*R[0]];
  const twist=k*.88+s*2.7+age*7;
  const co=Math.cos(twist),si=Math.sin(twist);
  const taper=smooth(u/.27);
  const width=(.12+.40*Math.sin(Math.PI*u)**.7)*taper*(.70+.30*Math.sin(Math.PI*s));
  const flank=(n:number):Point=>p.map((v,i)=>v+(R[i]*co+U[i]*si)*width*n+(-R[i]*si+U[i]*co)*width*.20*n*n) as Point;
  const fade=smooth(age/.041)*(1-smooth((age-.274)/.22));
  return {p,left:flank(-1.25),right:flank(.94),power:fade*taper*(.59+.41*u),width};
}
export function recallWindWake(m:Mesh,e:WindEvent,age:number){
  if(age<0||age>=.59)return;
  const k=clamp(e.variant??1,0,2),c=shadowColors[k],white=core[k];
  let a=recallWakeSection(e,age,0);
  // 16 instead of 20 segments: two translucent flanks and one crossed
  // bright spine take fewer vertices than the previous one-sided sheet.
  for(let i=1;i<=16;i++){
    const b=recallWakeSection(e,age,i/16),fa=a.power,fb=b.power;
    if(fa+fb>.004){
      band(m,a.left,b.left,b.p,a.p,mix(c,0x24308c,.36),white,0,0,fb*.76,fa*.76);
      band(m,a.p,b.p,b.right,a.right,white,c,fa*.60,fb*.60,0,0);
      ray(m,a.p,b.p,.012+a.width*.15,.012+b.width*.15,fa,fb,c,white,3.8);
    }
    a=b;
  }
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
  const head=smooth(age/.29);
  const fade=smooth(age/.041)*(1-smooth((age-.274)/.22));
  if(fade<.003)return;
  recallWindWake(m,e,age);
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
// The returning pressure rings bank into visible, opposed planes instead
// of remaining nearly horizontal. Their outer shoulders curl in depth;
// the terrain-contact crest and every release/retirement clock stay fixed.
export function recallVortexFold(q:number,u:number,k:number,h:number){
  const progress=clamp(q),travel=clamp(u),profile=recallRibbonProfile(progress,travel,k);
  const unfold=smooth(travel/.28),relax=1-.28*smooth((travel-.60)/.40);
  const bank=Math.min(Math.max(0,h-.33),profile.tilt*(1.60+.24*k)*relax);
  const roll=(.28+.67*unfold)*Math.sin(Math.PI*progress)**.68*relax;
  return {bank,roll,spread:(.98+.32*unfold)*profile.width,white:.76+.24*profile.lip};
}
function recallVortex(m:Mesh,e:WindEvent,age:number,n:number){
  const {foot:P}=placement(e);
  for(let k=0;k<n;k++){
    const {power,radius,h,rotation,u}=recallVortexBeat(n,k,age);
    if(power<.004)continue;
    const sign=k%2?-1:1;
    const knot=(q:number)=>{
      const profile=recallRibbonProfile(q,u,k),fold=recallVortexFold(q,u,k,h);
      const a=rotation+sign*(q-.5)*TAU*(.69+.20*smooth(u/.55));
      const sa=Math.sin(a),ca=Math.cos(a);
      const base=radius*(.86+.14*Math.cos(a+.39*k));
      const vertical=fold.bank*Math.sin(a+.8*k+sign*.22)+.20*Math.sin(q*TAU);
      const at=(w:number):Point=>{
        const curl=fold.roll*w*w;
        const r=base+w*.62*fold.spread+curl*.20*sign;
        const y=h+vertical+w*.71*profile.width+curl*.21;
        return P(r*sa,y,r*ca);
      };
      return {p:at(0),inner:at(-.36),outer:at(-1.34),lip:at(.70),alpha:power*profile.mask,profile,fold};
    };
    const tint=mix(shadowColors[k],0x40b8ff,.71);
    let A=knot(0);
    for(let i=1;i<=38;i++){
      const B=knot(i/38),fa=A.alpha,fb=B.alpha;
      if(fa+fb>=.004){
        band(m,A.outer,B.outer,B.inner,A.inner,0x3461df,tint,0,0,fb*.51,fa*.51);
        band(m,A.inner,B.inner,B.p,A.p,tint,0xa0eaff,fa*.51,fb*.51,fb*.88,fa*.88);
        band(m,A.p,B.p,B.lip,A.lip,0xf2ffff,tint,fa*.84*A.fold.white,fb*.84*B.fold.white,0,0);
        ray(m,A.p,B.p,.011+.023*A.profile.lip,.011+.023*B.profile.lip,fa*A.profile.lip,fb*B.profile.lip,tint,0xf5ffff,3.8);
      }
      A=B;
    }
  }
}

// A returned blade sends its energy across the ground as a shallow,
// travelling sheet rather than a circular wire. Its bright ridge leads a
// longer blue wake; the thin outer lip fades into the actual terrain.
export function recallGroundProfile(q:number,age:number,n:number,k:number){
  const u=clamp(q),life=clamp(age/.51),size=1-(1-life)**2.39;
  const belly=Math.sin(Math.PI*u)**.70;
  const radius=(2.76+n*.37+.71*k)*size;
  const width=Math.min(radius*.28,(.46+.12*n+.055*k)*size)*belly*(1-.46*life);
  return {radius,width,angle:u*TAU*(.56+.12*k)+age*2.23+TAU*k/n,
    height:.125+.19*Math.sin(Math.PI*u),alpha:Math.sin(Math.PI*u)**.49};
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
    const section=(q:number)=>{
      const p=recallGroundProfile(q,age,n,k),sin=Math.sin(p.angle),cos=Math.cos(p.angle);
      const at=(d:number,h:number)=>P((p.radius+d*p.width)*sin,h,(p.radius+d*p.width)*cos);
      return {tail:at(-1.42,.09),body:at(-.52,.11+p.height*wave*.14),
        ridge:at(0,.125+(p.height-.125)*wave),lip:at(.48,.08),alpha:wave*p.alpha};
    };
    let prev=section(0);
    for(let i=1;i<=34;i++){
      const next=section(i/34),fa=prev.alpha,fb=next.alpha;
      if(fa>=.003){
        const tint=mix(shadowColors[k],0x309fff,.62);
        band(m,prev.tail,next.tail,next.body,prev.body,0x315bd8,tint,0,0,fb*.32,fa*.32);
        band(m,prev.body,next.body,next.ridge,prev.ridge,tint,core[k],fa*.32,fb*.32,fb*.95,fa*.95);
        band(m,prev.ridge,next.ridge,next.lip,prev.lip,core[k],0x57b9ff,fa*.95,fb*.95,0,0);
      }
      prev=next;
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
// The wing profile is static; only the transform and opacity vary per frame.
const guardKnots=Array.from({length:9},(_,i)=>sealGuardProfile(i/8));
const guardRoot=sealGuardProfile(.18),guardTip=sealGuardProfile(.88);
function sealWingGuard(m:Mesh,P:(x:number,y:number,d?:number)=>Point,h:number,f:number){
  if(f<.004)return;
  for(const side of [-1,1]){
    const path=(p:ReturnType<typeof sealGuardProfile>,w:number)=>
      P(side*p.x,h+p.y+p.width*w,p.depth*(1-w*.38));
    const section=(i:number)=>{
      const p=guardKnots[i];
      return [path(p,-1),path(p,0),path(p,1)] as const;
    };
    let A=section(0);
    for(let i=0;i<8;i++){
      const a=i/8,b=(i+1)/8,B=section(i+1);
      const opacity=f*(1-.38*b);
      band(m,A[0],B[0],B[1],A[1],0x7656c4,0xbda6ff,opacity*.20,opacity*.20,opacity*.75,opacity*.75);
      band(m,A[1],B[1],B[2],A[2],0xbda6ff,0xd7e9ff,opacity*.73,opacity*.73,opacity*.35,opacity*.35);
      ray(m,A[1],B[1],.020*(1-.7*a),.020*(1-.7*b),f*(1-.33*a),opacity,0x8c7eff,0xecfaff,3.2);
      A=B;
    }
    const root=path(guardRoot,-1),tip=path(guardTip,-1);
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
  const departSin=departure?Math.sin(departure.heading):0,departCos=departure?Math.cos(departure.heading):0;
  const X=(x:number,y:number,d=0):Point=>{
    const v=P(x*ca+d*sa,hover+y,d*ca-x*sa);
    if(departure){
      const offset=(1.5-y)*departure.lean;
      v[0]+=departSin*offset;v[1]+=departure.lift;
      v[2]+=departCos*offset;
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
      let previous=P(pull.tail+(pull.head-pull.tail)*0/14);
      for(let j=0;j<14;j++){
        const b=pull.tail+(pull.head-pull.tail)*(j+1)/14,next=P(b);
        ray(m,previous,next,.020+.018*j/14,.023+.018*(j+1)/14,
          pull.power*j/14,pull.power*(j+1)/14,light,hot,4.4);
        previous=next;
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
