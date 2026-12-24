import { clamp, Mesh, type Point, TAU, mix } from './mesh';
import { attackDuration, attackImpactPhase, smooth } from './animation';
import type { WindEvent } from './effects';
import { band, flare, ray, seed01 } from './light';
import { placement } from './placement';
import { height } from './island';

const peak=(t:number,c:number,w:number)=>Math.exp(-(((t-c)/w)**2));

// The first cut is a travelling curved blade. Two independently released
// arcs of opposite pitch form the second cut. The tail peels off before the
// leading edge fades, instead of holding a static arch around the actor.
// The opening cut should remain legible against a bright daytime scene.
// A bevel carries the concentrated cyan pressure into the cutting edge;
// the outer face still dissolves toward a transparent tail.
export function openingCutMaterial(age:number){
  const u=clamp(age/.437),energy=smooth(age/.055)*(1-smooth((u-.39)/.61));
  return {tilt:.48,width:.86+.40*energy,face:.91+.08*energy,lip:.32+.38*energy,energy};
}
// The second, returning blade reads as a short wide fan of cyan pressure
// at its own release. The leading diagonal stays narrow; this is the
// contrasting sheet in the two-cut silhouette, not a third attack.
export function returningCutMaterial(age:number){
  const u=clamp(age/.51),energy=smooth(age/.055)*(1-smooth((u-.34)/.66));
  return {tilt:-.58,width:.76+1.17*energy,shoulder:.55+.36*energy,face:.91+.08*energy,energy};
}
// A returning edge leaves a single wide, curling pressure membrane.
// This is the after-image of the same sweep, not another strike. Its
// transparent outer surface moves independently of the character and
// retracts with the original second-cut lifetime.
export function returningVeilBeat(age:number){
  const travel=smooth((age-.045)/.32);
  return {power:smooth((age-.045)/.086)*(1-smooth((age-.235)/.225)),
    spread:.34+.97*travel, fold:.14+.78*travel, travel};
}
// The thin wake is shed from the opening stroke, not tethered to the
// moving hand. Its three strands peel toward the far end of the cut,
// twist apart in depth and lose light before the original blade expires.
export function openingWakeBeat(age:number,k:number){
  const local=age-(.035+.026*k);
  const u=smooth(local/(.31-.018*k));
  const power=smooth(local/.082)*(1-smooth((age-.245-k*.012)/(.192-k*.012)));
  return {u,power:power*(1-.18*k),head:smooth((local+.02)/.13),tail:smooth((age-.14)/.295),separation:.16+.81*u};
}
// Concentrate pressure in the *moving* section of the blade rather than
// stretching a constant white tube along the entire arc. The leading
// tip and peeling tail narrow independently. No extra mesh or hit.
export function cutPressureProfile(q:number,head:number,tail:number,u:number){
  const progress=clamp((q-tail)/Math.max(.055,head-tail));
  const crest=smooth(progress/.31)*(1-smooth((progress-.72)/.28));
  const taper=1-.28*smooth((u-.39)/.61);
  return {crest,width:(.50+.67*crest)*taper,edge:(.013+.033*crest)*taper,
    light:.78+.22*crest};
}
function crescent(m:Mesh,e:WindEvent,age:number,second:boolean){
  const first=e.combo===1;
  const a=age-(second?.137:0),duration=first?.437:second?.51:.59;
  if(a<0||a>=duration)return;
  const u=clamp(a/duration);
  const {point:P,R}=placement(e);
  const sense=first||second?1:-1;
  const material=openingCutMaterial(a);
  const returning=returningCutMaterial(a);
  const tilt=first?material.tilt:second?returning.tilt:.77;
  const ct=Math.cos(tilt),st=Math.sin(tilt);
  const head=smooth((a+.018)/.127);
  const tail=smooth((u-.29)/.74);
  const fade=(.38+.62*smooth(a/.036))*(1-smooth((u-.55)/.45));
  const reach=2.82+1.06*(1-(1-u)**2);
  const path=(q:number,w:number):Point=>{
    const angle=(q-.5)*(first?2.16:2.70),sa=Math.sin(angle),ca=Math.cos(angle);
    const x=sense*reach*sa;
    // The feathered face twists in depth along the blade, rather than
    // sliding like a single flat card. Its original bright spine stays.
    const roll=(first?.29:second?-.30:.21)*(1-u)*sa;
    const h=(first?-.53:second?.41:-.60)*(1-ca*1.51)+w*(1+.37*roll);
    const d=.77+3.89*a+.68*(1-ca)+.54*sa-w*(.73+roll);
    const drift=(first?-.68:second?.78:.16)*(1-u);
    return P(x*ct-h*st+drift,1.47+.47*u+x*st+h*ct,d);
  };
  const mask=(q:number)=>fade*smooth((head-q+.05)/.11)*smooth((q-tail+.09)/.18)*Math.sin(q*Math.PI)**.42;
  for(let i=0;i<56;i++){
    const q=i/56,k=(i+1)/56,fa=mask(q),fb=mask(k);
    if(fa+fb<.004)continue;
    const p=path(q,0),b=path(k,0);
    // The cutting edge retains its thin white core, but the pressure face
    // is a broad, tapered cyan wedge instead of a pair of faint lines.
    // The returning arc has a slightly different width and timing.
    const w=(first?material.width:second?returning.width:1.04)*sense*(1-.64*u);
    const taper=(v:number)=>Math.sin(Math.PI*v)**(second?.64:.86)*(second?.55+.45*smooth(v/.68):.52+.48*Math.sin(Math.PI*v*.72));
    const pressureA=cutPressureProfile(q,head,tail,u),pressureB=cutPressureProfile(k,head,tail,u);
    const wa=w*taper(q)*pressureA.width,wb=w*taper(k)*pressureB.width;
    const innerA=path(q,.38*wa),innerB=path(k,.38*wb);
    const shoulder=first?.55+.26*material.energy:second?returning.shoulder:.55;
    const glow=first?material.face:second?returning.face:.91;
    band(m,path(q,wa),path(k,wb),innerB,innerA,first?0x2053df:0x1745dd,first||second?0x22bdf4:0x159cf4,0,0,fb*shoulder,fa*shoulder);
    band(m,innerA,innerB,b,p,first||second?0x22bdf4:0x159cf4,first?0xb3faff:second?0xbafaff:0x65eaff,fa*shoulder,fb*shoulder,fb*glow,fa*glow);
    band(m,path(q,-.16*wa),path(k,-.16*wb),b,p,0x307bf9,0xc8ffff,0,0,fb*.92,fa*.92);
    ray(m,p,b,pressureA.edge,pressureB.edge,fa*pressureA.light,fb*pressureB.light,0x19b7ff,0xf5ffff,4.5);
    // A restrained detached refractive lip follows the real sweep,
    // vanishing sooner than the blade. No actor-attached ghost meshes.
    const lip=smooth(a/.065)*(1-smooth((u-.33)/.44));
    if(i>8&&i<46){
      const offset=first?1.13+.16*material.energy:1.08;
      const opacity=first?material.lip:.32;
      ray(m,path(q,offset*wa),path(k,offset*wb),.009,.009,fa*lip*opacity,fb*lip*opacity,0x5ebdff,0xc7f7ff,2.4);
    }
  }
  if(second){
    const veil=returningVeilBeat(a);
    if(veil.power>.003){
      // Offset the far shoulder along the existing slash; broad at the
      // leading half, feathering to nothing at both tips. In contrast
      // to the bright bevel, this surface is softly luminous and folded
      // in depth so it shows the volume travelling beyond the sword.
      const Q=(q:number,w:number):Point=>{
        const envelope=Math.sin(Math.PI*q)**.8;
        const ridge=.43+.54*smooth(q/.78);
        const depth=w*veil.spread*envelope*ridge;
        const p=path(q,(.67+depth)*envelope*(1-.46*u));
        const curl=Math.sin(q*Math.PI*1.38)*veil.fold*depth;
        p[0]+=Math.sin(e.angle)*(.26+veil.travel*.67+curl);
        p[2]+=Math.cos(e.angle)*(.26+veil.travel*.67+curl);
        p[1]+=.14+(.16+veil.travel*.40)*envelope+depth*.18;
        return p;
      };
      const opacity=(q:number)=>veil.power*mask(q)*(.50+.50*smooth(q/.65));
      for(let j=0;j<30;j++){
        const q=j/30,v=(j+1)/30,fa=opacity(q),fb=opacity(v);
        if(fa+fb<.004)continue;
        const A=Q(q,.38),B=Q(v,.38);
        band(m,Q(q,-.15),Q(v,-.15),B,A,0x2a55d7,0x76daff,0,0,fb*.64,fa*.64);
        band(m,A,B,Q(v,1.14),Q(q,1.14),0x76daff,0x4d80e9,fa*.64,fb*.64,0,0);
        if(j>6&&j<27)ray(m,A,B,.010,.008,fa*.42,fb*.42,0x59baff,0xd4f8ff,3.2);
      }
    }
  }
  if(first)for(let k=0;k<3;k++){
    const wake=openingWakeBeat(a,k);if(wake.power<.004)continue;
    // Phase offsets let the fine filaments diverge instead of drawing
    // three concentric strokes. The existing face is left untouched.
    const W=(q:number,w=0):Point=>{
      const p=path(q,0),env=Math.sin(Math.PI*q)**.67;
      const turn=q*TAU*1.14+k*TAU/3-2.9*wake.u;
      const r=wake.separation*(.43+.64*env);
      p[0]+=R[0]*(.26*wake.u+r*Math.cos(turn)*.43);
      p[2]+=R[2]*(.26*wake.u+r*Math.cos(turn)*.43);
      p[0]+=Math.sin(e.angle)*(.20+.80*wake.u+.18*Math.sin(turn));
      p[2]+=Math.cos(e.angle)*(.20+.80*wake.u+.18*Math.sin(turn));
      p[1]+=.22+.65*wake.u+r*Math.sin(turn)*.57+w;
      return p;
    };
    const opacity=(q:number)=>wake.power*Math.sin(Math.PI*q)**.70*smooth((wake.head-q+.06)/.15)*smooth((q-wake.tail+.08)/.19);
    for(let i=0;i<16;i++){
      const f=i/16,g=(i+1)/16,fa=opacity(f),fb=opacity(g);
      if(fa+fb<.004)continue;
      const A=W(f),B=W(g),width=.055+.052*wake.u;
      band(m,W(f,-width),W(g,-width),B,A,0x3b7cde,0x8ddcff,0,0,fb*.25,fa*.25);
      ray(m,A,B,.014,.014,fa*.66,fb*.66,0x5bb5ff,0xdfffff,3.8);
    }
  }
  if(first)for(let k=0;k<11;k++){
    // Brief needles are carried along the departing cutting edge, not
    // emitted from an enemy on contact. Staggered speed, width and decay
    // are fixed at release so a missed attack has exactly the same wake.
    const seed=seed01(k*7+e.id*11),delay=.105+.062*seed;
    const local=a-delay,life=.16+.073*seed01(k*13+2);
    if(local<=0||local>=life)continue;
    const v=local/life,opacity=smooth(v/.20)*(1-smooth((v-.38)/.62));
    const q=.55+.35*seed01(k*23+4),start=path(q,0),tip=path(Math.min(1,q+.1),0);
    const d:Point=[tip[0]-start[0],tip[1]-start[1],tip[2]-start[2]];
    const len=Math.hypot(...d)||1,travel=.16+v*(.68+seed*.64),length=.26+.38*seed;
    const pos=(n:number):Point=>[start[0]+d[0]/len*n+Math.sin(e.angle)*(.37+.53*v),start[1]+d[1]/len*n+.28+.70*seed+.24*v,start[2]+d[2]/len*n+Math.cos(e.angle)*(.37+.53*v)];
    ray(m,pos(travel),pos(travel+length),.006,.013,opacity*.12,opacity*.86,0x6da6ff,0xeaffff,3.8);
  }
  flare(m,path(head,0),R,.43,fade*peak(a,.081,.05),0x6dcfff,0xf5ffff,1.8);
}

// The two pulses are timed to meet Lissa at opposed ends of a crossing dash.
export function gateBeat(age:number){
  const fade=smooth(age/.051)*(1-smooth((age-.91)/.14));
  const first=peak(age,.14,.064),second=peak(age,.67,.080),close=peak(age,.902,.045);
  const pulse=Math.max(first,second)*fade;
  // The apertures must already have volume at the first flash;
  // the old .115s delay left them almost invisible at .14.
  const open=smooth((age-.035)/.115);
  const turn=.13+1.30*smooth((age-.24)/.28)-1.24*smooth((age-.49)/.20);
  const collapse=smooth((age-.762)/.16);
  const spread=(.42+4.54*open+.78*smooth((age-.43)/.28))*(1-.86*collapse);
  return {fade,pulse,open,turn,spread,first,second,collapse,close};
}

// A short, coherent bridge between the two apertures. The distinct peaks
// follow the gate choreography instead of leaving a permanent laser line.
export function gateLinkBeat(age:number){
  const b=gateBeat(age),contact=peak(age,.504,.043);
  const power=b.fade*b.open*Math.max(.78*b.first,peak(age,.235,.075),.75*contact,.90*b.second,.84*b.close);
  return {power, width:.06+.21*power};
}

// Opposed aperture accents are separate from the main hit pulse, fixed
// to the same chronology as the geometric sound and motion. No damage events.
export function apertureAccents(age:number){
  const b=gateBeat(age),rightHit=peak(age,.235,.042),leftHit=peak(age,.504,.043);
  return {left:Math.max(b.first,.88*leftHit,.83*b.close),
    right:Math.max(.70*b.first,.95*rightHit,b.second,.83*b.close)};
}
export function gateTransitBeat(age:number){
  for(const [start,end,dir] of [[.14,.235,1],[.405,.504,-1],[.555,.67,1]] as const){
    if(age<start||age>=end+.025)continue;
    const u=clamp((age-start)/(end-start));
    const head=dir>0?u:1-u;
    const power=smooth((age-start)/.018)*(1-smooth((age-end)/.025));
    return {head,dir,power};
  }
  return {head:.5,dir:1,power:0};
}

// The quiet aperture is a violet-glass volume rather than an equally
// bright second light source. Its own accent energises the facets and rim
// before the opposite aperture answers; the existing timing is unchanged.
export function apertureMaterial(age:number,side:number){
  const accents=apertureAccents(age);
  const energy=smooth((side<0?accents.left:accents.right)/.83);
  return {energy,rim:.48+.52*energy,face:.65+.35*energy};
}
// A pair of fine, detached contour echoes recede from the last open
// aperture positions as the bright primary faces fold toward the centre.
// They are not another firing gate or an actor-attached ghost.
export function apertureExitBeat(age:number,k:number){
  const local=age-(.765+k*.047);
  const u=smooth(local/.35);
  const power=smooth(local/.065)*(1-smooth((local-.095)/.23))*(k?.52:.87);
  return {u,power,scale:.98-.29*u,depth:.11+.98*u+.23*k};
}
function apertureExit(m:Mesh,e:WindEvent,age:number){
  if(age<.765||age>=1.15)return;
  const {point:P}=placement(e);
  const anchor=gateBeat(.755),h=1.95+.19*anchor.open+.27*Math.sin(.755*5.7);
  for(const s of [-1,1])for(let k=0;k<2;k++){
    const b=apertureExitBeat(age,k);if(b.power<.004)continue;
    const turn=s*(anchor.turn+.78*b.u+.13*k),spread=anchor.spread*(1-.11*b.u);
    const V=(i:number):Point=>{
      const a=i*TAU/4,rx=Math.sin(a)*1.29*b.scale,ry=Math.cos(a)*1.93*b.scale;
      return P(s*spread+Math.cos(turn)*rx+Math.sin(turn)*b.depth,
        h+ry+.19*b.u,-Math.sin(turn)*rx+Math.cos(turn)*b.depth);
    };
    for(let i=0;i<4;i++){
      const A=V(i),B=V(i+1);
      const Q=(u:number):Point=>[mixPoseLocal(A[0],B[0],u),mixPoseLocal(A[1],B[1],u),mixPoseLocal(A[2],B[2],u)];
      const mask=b.power*(i%2?.77:1);
      ray(m,Q(.03),Q(.97),.028,.018,mask,mask*.82,k?0x7561bb:0x507be7,k?0xc2caf5:0xf0ffff,3.2);
    }
  }
}
function mixPoseLocal(a:number,b:number,u:number){return a+(b-a)*u;}
// A compact focusing aperture forms only while energy crosses the gap.
export function gateFocusBeat(age:number){
  const b=gateBeat(age),link=gateLinkBeat(age).power;
  const power=b.fade*b.open*(1-b.collapse)*Math.max(.92*peak(age,.19,.075),.85*peak(age,.48,.06),peak(age,.63,.079),.70*link);
  return {power,scale:.76+.24*power,twist:.10+.27*Math.sin(age*7.4)};
}
function gateFocus(m:Mesh,e:WindEvent,age:number,h:number){
  const focus=gateFocusBeat(age);
  if(focus.power<.008)return;
  const {point:P}=placement(e);
  const c=Math.cos(focus.twist),s=Math.sin(focus.twist);
  const V=(x:number,y:number,d=0)=>P(c*x+s*d,h+y,-s*x+c*d-.08);
  const scale=focus.scale,power=focus.power;
  const vertex=(i:number,q=1)=>V(Math.sin(i*TAU/4)*1.80*scale*q,Math.cos(i*TAU/4)*1.20*scale*q);
  const front=V(0,0,-.38),back=V(0,0,.38);
  for(let i=0;i<4;i++){
    const a=vertex(i),b=vertex(i+1);
    // Keep the opening transparent: bevels frame the moving energy, rather
    // than hide the actor or mimic a third enemy-hit flash.
    band(m,a,b,vertex(i+1,.82),vertex(i,.82),0x2989ff,0xdfffff,power*.72,power*.72,power*.38,power*.38);
    ray(m,a,b,.035+.027*power,.035+.027*power,power,power,0x52d5ff,0xf5ffff,3.8);
    ray(m,a,back,.018,.009,.42*power,.16*power,0x5d7acb,0xb0eeff,2);
    ray(m,a,front,.015,.006,.42*power,.15*power,0x3da9fd,0xeaffff,2);
  }
  ray(m,V(0,-1.20*scale),front,.015,.048,.30*power,.75*power,0x368aff,0xf5ffff,3);
  ray(m,front,V(0,1.20*scale),.048,.015,.75*power,.27*power,0x368aff,0xf5ffff,3);
}
// The opposing apertures define a tall, transparent pressure corridor.
// Connect their actual upper and lower tips rather than draw a screen
// rectangle: orbiting the camera still reveals the same world-space plane.
export function gateCorridor(m:Mesh,e:WindEvent,age:number){
  if(e.combo!==3||age<0||age>=1.05)return;
  const b=gateBeat(age),power=gateLinkBeat(age).power;
  if(power<.009)return;
  const {point:P}=placement(e);
  const h=1.95+.19*b.open+.27*Math.sin(age*5.7),ry=1.93+.24*b.pulse;
  const line=(u:number,v:number):Point=>P(b.spread*(2*u-1),h+ry*v,.27*(2*u-1)*Math.sin(5.1*age));
  for(const sign of [-1,1]){
    // Both straight rims share the gate apexes. The soft inner facets
    // transmit the terrain and fighter, while the cyan edges catch light.
    const r=(u:number,v:number)=>line(u,v*sign);
    for(let i=0;i<8;i++){
      const a=i/8,c=(i+1)/8;
      band(m,r(a,.20),r(c,.20),r(c,.70),r(a,.70),0x4457d7,0x3666ef,power*.045,power*.045,power*.145,power*.145);
      band(m,r(a,.70),r(c,.70),r(c,1),r(a,1),0x3666ef,0x8bcfff,power*.145,power*.145,power*.25,power*.25);
    }
    ray(m,r(0,1),r(1,1),.047,.047,power*.98,power*.98,0x478eff,0xf5ffff,4.2);
  }
}
// A thin pressure edge sweeps beyond the apertures, as in the low blue
// cross-field line of the reference. It is emitted at the locked cast
// location, with two independently travelling tips and a rapidly fading
// spine; neither the camera nor the moving hero can drag the line.
export function gateOuterBeat(age:number){
  const b=gateBeat(age),u=smooth((age-.075)/.21);
  const tail=smooth((age-.70)/.31);
  const power=b.fade*b.open*(1-tail)*(.36+.64*Math.max(b.first,b.second,peak(age,.504,.072)));
  return {power,extent:b.spread+3.1*u,travel:u,tail};
}
export function gateOuterEdge(m:Mesh,e:WindEvent,age:number){
  if(e.combo!==3||age<0||age>=1.02)return;
  const b=gateOuterBeat(age);
  if(b.power<.008)return;
  const {foot:P}=placement(e);
  const grounded=Math.abs(e.y-height(e.x,e.z))<.8;
  // Conform the low line to sloping ground. In midair it stays on the
  // original elevated attack plane and never paints a fictitious floor.
  const extent=grounded?b.extent:b.extent*.84;
  for(const s of [-1,1]){
    const point=(u:number,h=0):Point=>{
      const p=P(s*extent*u,grounded?.36:.52,.24);
      if(grounded)p[1]=Math.max(p[1],height(p[0],p[2])+.23);
      p[1]+=h;return p;
    };
    const alpha=(u:number)=>b.power*(.34+.66*smooth(u/.15))*(1-smooth((u-.83)/.17));
    const pulse=(u:number)=>Math.exp(-(((u-.80*b.travel-.08)/.19)**2));
    for(let i=0;i<16;i++){
      const u=i/16,v=(i+1)/16,a=alpha(u),c=alpha(v),w=.018+.012*pulse(u),q=.018+.012*pulse(v);
      ray(m,point(u),point(v),w,q,a,c,0x457cf2,0xd1f8ff,3.8);
      band(m,point(u),point(v),point(v,.19),point(u,.19),0x579eff,0x395bd0,a*.33,c*.33,0,0);
    }
  }
}

function crossing(m:Mesh,e:WindEvent,age:number){
  if(age<0||age>=1.15)return;
  apertureExit(m,e,age);
  if(age>=1.05)return;
  const {point:P,R}=placement(e);
  const {fade,pulse,turn,open,spread,first,collapse,close}=gateBeat(age);
  const h=1.95+.19*open+.27*Math.sin(age*5.7);
  const center=P(0,h,0);
  const contact=peak(age,.504,.043),accents=apertureAccents(age);
  // A pair of cut diamonds, each with a front and back apex. The razor
  // edges and inner planes rotate in 3D while the line travels between them.
  for(const s of [-1,1]){
    const twist=s*turn,bright=s<0?accents.left:accents.right;
    const material=apertureMaterial(age,s),charge=material.energy;
    const edge=mix(0x7561bb,0x2989ff,charge);
    const hot=mix(0xb3a0dc,0xddffff,charge);
    const intensity=fade*open,rx=1.29*(1-.21*collapse),ry=1.93+.24*pulse;
    const gate=(x:number,y:number,d=0)=>P(s*spread+Math.cos(twist)*x+Math.sin(twist)*d,
      h+y,-Math.sin(twist)*x+Math.cos(twist)*d+.27*s*Math.sin(5.1*age));
    if(intensity>.002){
      const front=gate(0,0,-.96),back=gate(0,0,.96);
      const vertex=(i:number,scale:number)=>gate(Math.sin(i*TAU/4)*rx*scale,Math.cos(i*TAU/4)*ry*scale);
      for(let j=0;j<4;j++){
        const a=vertex(j,1),b=vertex(j+1,1);
        const shell=intensity*material.face,rim=intensity*material.rim;
        m.vertex(back,mix(0x241646,0x1e1dc1,charge),shell*.66);
        m.vertex(a,mix(0x483565,0x4654fd,charge),shell*.30);
        m.vertex(b,mix(0x36234f,0x3650f6,charge),shell*.16);
        m.vertex(front,mix(0x332051,0x188aff,charge),shell*(.48+bright*.40));
        m.vertex(a,mix(0x68528c,0x19b9ff,charge),shell*.14);
        m.vertex(b,mix(0x8570b7,0x7affff,charge),shell*.33);
        ray(m,back,a,.016,.027,rim*.51,rim*.51,mix(0x6b5b95,0x6c7dff,charge),hot);
        ray(m,a,front,.028,.009,rim*.83,rim*.42,edge,hot);
        ray(m,a,b,.047+.076*bright,.047+.076*bright,rim,rim,edge,hot,5);
        const outer=1.26+.26*turn;
        ray(m,vertex(j,outer),vertex(j+1,outer),.021,.014,rim*.74,rim*.51,edge,hot);
        ray(m,vertex(j,.71),vertex(j+1,.71),.038,.033,rim*.75,rim*.48,mix(0x543a8c,0x314ffc,charge),hot);
      }
      const light=intensity*Math.max(bright,.58*close,.42*contact);
      flare(m,gate(0,0,-.11),R,2.38+.82*bright,light,0x458aff,0xfeffff,1.42);
    }
  }
  gateCorridor(m,e,age);
  gateOuterEdge(m,e,age);
  const bridge=gateLinkBeat(age),link=bridge.power;
  if(link>.009){
    // A wide translucent sheet and a single luminous travelling spine
    // connect the actual gate centres. The edge fades into the air, not
    // a separate screen overlay, and the body of the beam breathes.
    const spine=(u:number,w:number)=>{
      const x=spread*(2*u-1);
      const envelope=Math.sin(u*Math.PI);
      const lift=.12*Math.sin(u*TAU-age*23)*envelope;
      const depth=.27*(2*u-1)*Math.sin(5.1*age);
      return P(x,h+lift+w,depth);
    };
    for(let i=0;i<10;i++){
      const u=i/10,v=(i+1)/10;
      const current=(u:number)=>link*(.74+.26*Math.cos(u*TAU*1.7-age*18)**2);
      const width=(u:number)=>bridge.width*(.78+.22*Math.sin(Math.PI*u));
      const A=spine(u,0),B=spine(v,0),fa=current(u),fb=current(v),wa=width(u),wb=width(v);
      ray(m,A,B,wa,wb,fa,fb,0x3179ff,0xdfffff,3.8);
      for(const sign of [-1,1]){
        band(m,A,B,spine(v,sign*wb*2.35),spine(u,sign*wa*2.35),0x6bbdff,0x2420ff,fa*.46,fb*.46,0,0);
      }
    }
    const transit=gateTransitBeat(age);
    if(transit.power>.005){
      const front=transit.head,tail=clamp(front-transit.dir*.26);
      const power=transit.power*fade*open;
      for(let j=0;j<7;j++){
        const a=tail+(front-tail)*j/7,b=tail+(front-tail)*(j+1)/7;
        const f=power*(.25+.75*(j+1)/7);
        ray(m,spine(a,0),spine(b,0),.078,.119,f,f,0x458fff,0xffffff,5.1);
        for(const sign of [-1,1]){
          band(m,spine(a,0),spine(b,0),spine(b,sign*.31),spine(a,sign*.31),0x51d5ff,0x4855e9,f*.87,f*.87,0,0);
        }
      }
      flare(m,spine(front,0),R,.85+.44*power,power,0x48aaff,0xf3ffff,1.42);
    }
    for(let k=0;k<3;k++){
      const path=(u:number,w:number)=>{
        const lift=.51*Math.sin(u*TAU*(1+k*.5)+age*19+k)*Math.sin(u*Math.PI);
        return P(spread*(2*u-1),h+lift+w,Math.sin(u*TAU+age*7+k)*.42);
      };
      for(let i=0;i<27;i++){
        const a=i/27,b=(i+1)/27;
        const f=link*(.42+.58*Math.sin(a*8+age*12+k)**2);
        ray(m,path(a,0),path(b,0),.04,.04,f,f,0x317eff,0xb0ffff,4.2);
        band(m,path(a,-.52),path(b,-.52),path(b,0),path(a,0),0x2420ff,0x309eff,0,0,f*.49,f*.49);
      }
    }
  }
  gateFocus(m,e,age,h);
  const impact=Math.max(first,close,.72*contact);
  flare(m,center,R,1.06+2.98*impact,fade*(.22+.78*impact),0x297fff,0xffffff,1.92);
  if(impact>.01){
    const l=fade*impact,w=.58*impact;
    // The compressed centre burns through white for three short beats.
    for(const s of [-1,1]){
      band(m,center,P(w*s,h,-.17),P(0,h+2.16*s,-.17),center,0xffffff,0xeaffff,l,l,l*.67,l);
      band(m,center,P(0,h+w*s,-.17),P(-3.04*s,h,-.17),center,0xffffff,0xeaffff,l,l,l*.72,l);
    }
  }
  if(close>.018){
    for(let i=0;i<4;i++){
      const x=(i-1.5)*.84;
      ray(m,P(x,h-2.95),P(x,h),.001,.13,0,close,0x39bdff,0xffffff,5.5);
      ray(m,P(x,h),P(x,h+2.95),.13,.001,close,0,0x39bdff,0xffffff,5.5);
    }
  }
}

export function prismBeat(age:number){
  const u=clamp(age/1.18);
  const fade=smooth(age/.055)*(1-smooth((u-.61)/.39));
  const build=smooth((age-.05)/.30);
  const release=smooth((age-.36)/.12)*(1-smooth((age-.50)/.35));
  const rise=4.8*build*(1-smooth((age-.78)/.38));
  const fall=7.1*(1-smooth((age-.029)/.328));
  return {fade,build,release,rise,fall};
}

// The descending face is luminous before the impact, with the strongest
// band just above the lower rim. Once the square lands, fade the sheet
// rapidly so the character and the subsequent rising energy remain legible.
export function prismCurtainBeat(age:number){
  const approach=smooth(age/.055)*(1-smooth((age-.31)/.18));
  const contact=peak(age,.356,.072);
  const scatter=smooth((age-.395)/.18);
  return {approach,contact,scatter,face:approach*(.23+.40*contact)+.055*contact};
}

// Release is a separate rising plane, starting just above the actual
// contact and thinning as it opens the view of the suspended caster.
export function prismReboundBeat(age:number){
  const u=smooth((age-.425)/.405);
  const power=smooth((age-.425)/.085)*(1-smooth((age-.69)/.28));
  return {height:.13+4.92*u,power,extent:.86+.12*u,tail:.18+.76*u};
}

// Two narrower wavefronts follow the original rising pane a fraction
// later. Each is a genuinely separate world-space pressure surface, with
// a fading inner bevel. They step upward instead of cloning the full cage.
export function prismEchoBeat(age:number,layer:number){
  const b=prismReboundBeat(age-.085*layer);
  const end=1-smooth((age-.79)/.18);
  return {height:b.height,power:b.power*end*(layer===1?.79:.60),
    extent:b.extent*(layer===1?.82:.61)};
}

// Two wind sheets unwind around the descending prism on contact. The
// luminous seams are carried by a soft curved face, not a rigid hoop.
// Their radial extent and height run on the original release clock.
export function prismWakeBeat(age:number){
  const u=smooth((age-.37)/.38);
  const power=smooth((age-.36)/.12)*(1-smooth((age-.50)/.35));
  return {power,extent:.49+.34*u,width:.43+.47*u,turn:age*7};
}
// At contact, the square's fine inner rim briefly lights and a pair of
// narrow pressure traces race outward across the terrain. Unlike the
// raised slab these traces follow the floor, remain anchored to the cast,
// and fade tail-first without another hit or a second bright flash.
export function prismFloorSignal(age:number){
  const u=smooth((age-.33)/.32);
  const power=smooth((age-.31)/.08)*(1-smooth((age-.47)/.35));
  return {power,reach:1.04+1.68*u,inner:.91,head:u};
}
export function prismFloorTraces(m:Mesh,e:WindEvent,radius:number,age:number){
  const {foot:P}=placement(e),signal=prismFloorSignal(age);
  if(signal.power<.003)return;
  const grounded=Math.abs(e.y-height(e.x,e.z))<.8;
  const point=(x:number,z:number):Point=>{const p=P(x,0,z);p[1]+=.14;return p;};
  // Delicate inlaid border, separated from the original leading rim.
  for(let side=0;side<4;side++){
    const a=side*TAU/4,b=a+TAU/4,r=radius*signal.inner;
    const at=(u:number)=>point(r*(Math.sin(a)*(1-u)+Math.sin(b)*u),r*(Math.cos(a)*(1-u)+Math.cos(b)*u));
    for(let i=0;i<8;i++)ray(m,at(i/8),at((i+1)/8),.022,.022,signal.power*.77,signal.power*.77,0x68c8ff,0xe6ffff,3.8);
  }
  // An elevated platform receives only its own border, never a floating
  // trace extending far beyond its support. World terrain gets the wake.
  if(!grounded)return;
  for(const sign of [-1,1]){
    const len=radius*signal.reach;
    const at=(u:number)=>point(sign*(radius*.87+(len-radius*.87)*u),0);
    const power=(u:number)=>signal.power*(1-smooth((u-.56)/.44))*(.62+.38*smooth(u/.17));
    for(let i=0;i<18;i++){
      const a=i/18,b=(i+1)/18;
      const w=(u:number)=>.023*(1-.76*u);
      ray(m,at(a),at(b),w(a),w(b),power(a),power(b),0x2a97ff,0xc3eeff,3.8);
    }
  }
}
// Fill the existing contact glyph with small terrain-following triangles.
// A single triangle from the centre to each corner can sink half of the
// lit surface into a convex hill. Floating supports keep the old flat fan.
export function prismGroundPatch(m:Mesh,e:WindEvent,radius:number,light:number,sector?:number){
  if(light<=0)return;
  const {foot:P}=placement(e);
  const grounded=Math.abs(e.y-height(e.x,e.z))<.8;
  const n=grounded?8:1;
  for(let j=sector??0;j<(sector===undefined?4:sector+1);j++){
    const a=j*TAU/4,b=a+TAU/4;
    const emit=(i:number,k:number)=>{
      const u=i/n,v=k/n,w=1-u-v;
      const x=radius*(Math.sin(a)*u+Math.sin(b)*v),z=radius*(Math.cos(a)*u+Math.cos(b)*v);
      let p:Point;
      if(grounded){p=P(x,0,z);p[1]+=.12;}
      else p=P(x,.105+.015*w,z);
      const edge=u+v>0?mix(0x29baff,0x8defff,v/(u+v)):0xd9f8ff;
      m.vertex(p,mix(0xd9f8ff,edge,u+v),light*(.54*w+.46*u+.35*v));
    };
    for(let i=0;i<n;i++)for(let k=0;k<n-i;k++){
      emit(i,k);emit(i+1,k);emit(i,k+1);
      if(i+k<n-1){emit(i+1,k);emit(i+1,k+1);emit(i,k+1);}
    }
  }
}

// The lower leading edge drops onto the ground seal. A new plane of light
// then runs back up the four corners. Each edge has its own travel time.
function verdict(m:Mesh,e:WindEvent,age:number){
  if(age<0||age>=1.18)return;
  const {foot:P,point,R}=placement(e);
  const {fade,release,rise,build,fall}=prismBeat(age);
  const curtain=prismCurtainBeat(age),ascend=prismReboundBeat(age);
  const rebound=smooth((age-.425)/.34);
  const focus=peak(age,.371,.073),breakup=smooth((age-.565)/.31);
  const radius=3.12+.40*build+.89*breakup;
  const ring=(angle:number,h:number,k=1)=>P(Math.sin(angle)*radius*k,h+.105,Math.cos(angle)*radius*k);
  const seal=fade*(focus+.74*release);
  const groundLight=seal*(1-.56*smooth((age-.40)/.19));
  for(let j=0;j<4;j++){
    const a=j*TAU/4,b=a+TAU/4;
    const A=ring(a,0),B=ring(b,0);
    // Subdivide the floor edge so that it follows hills, but keep the
    // descending square planar while overhead and on raised platforms.
    const edge=(u:number,h:number,k:number)=>{
      const x=Math.sin(a)*(1-u)+Math.sin(b)*u,z=Math.cos(a)*(1-u)+Math.cos(b)*u;
      return P(k*x*radius,.105+h,k*z*radius);
    };
    const f=fade*(.53+.47*build);
    for(let i=0;i<8;i++){
      const u=i/8,v=(i+1)/8;
      ray(m,edge(u,0,1),edge(v,0,1),.064,.064,f,f,0x1845ff,0xdfffff,4.7);
      if(focus>.01)ray(m,edge(u,0,.72),edge(v,0,.72),.037,.043,f*focus,f*focus,0x469cff);
    }
    const a0=ring(a,fall),b0=ring(b,fall);
    const top=fall+5.25+3.45*rebound,a1=ring(a,top),b1=ring(b,top);
    const edgePower=fade*(1-breakup)*(1-.58*smooth((age-.46)/.20));
    // A transmissive curtain, brightest at the leading rim.
    if(edgePower>.001){
      // Three graduated bands travel as one translucent face with
      // the descending rim. The top dissolves, preserving the skyline.
      const midA=ring(a,fall+.82),midB=ring(b,fall+.82);
      const upperA=ring(a,fall+2.56),upperB=ring(b,fall+2.56);
      const face=curtain.face*fade;
      band(m,a0,b0,midB,midA,0x78baff,0x3d55fd,face*.84,face*.84,face*.62,face*.62);
      band(m,midA,midB,upperB,upperA,0x4e7eff,0x5347ec,face*.62,face*.62,face*.28,face*.28);
      band(m,upperA,upperB,b1,a1,0x4c5cff,0x201e9e,face*.28,face*.28,0,0);
      // A narrow inner leading bevel frames the face in the same position.
      const lead=curtain.approach*fade;
      band(m,ring(a,fall+.08,.77),ring(b,fall+.08,.77),b0,a0,0x2545ff,0xd4faff,lead*.10,lead*.10,lead*.90,lead*.90);
      // A real descending translucent square closes across the cage,
      // not merely lines at the four corners. Its central surface fades
      // before reaching Lissa; the perimeter stays hot until contact.
      const slab=lead*(1-smooth((age-.30)/.115));
      const middle=point(0,fall+.113,0);
      m.vertex(middle,0x4989ff,slab*.24);
      m.vertex(ring(a,fall+.045,.77),0x6ab8ff,slab*.48);
      m.vertex(ring(b,fall+.045,.77),0x92caff,slab*.48);
      ray(m,ring(a,fall+.16,.77),ring(b,fall+.16,.77),.036,.036,slab*.88,slab*.88,0x629fff,0xf4ffff,3.8);
      // The short vertical luminous band travels with the actual slab.
      const ribbon=curtain.contact*fade;
      band(m,a0,b0,ring(b,fall+.50),ring(a,fall+.50),0x9fe5ff,0x5577ef,ribbon*.75,ribbon*.75,0,0);
      ray(m,a0,a1,.045,.009,edgePower,0,0x449eff);
      ray(m,a0,b0,.135,.135,edgePower,edgePower,0x247aff,0xf6ffff,5.3);
      ray(m,ring(a,fall+.22),ring(b,fall+.22),.021,.021,.78*edgePower,.78*edgePower,0x5a77ff);
      if(fall>.1)ray(m,A,a0,.025,.013,.59*edgePower,.8*edgePower,0x976fff);
      if(j===0||j===3)band(m,A,B,b0,a0,0x3661ef,0x34c7ff,0,0,edgePower*.18,edgePower*.18);
    }
    if(seal>.002){
      prismGroundPatch(m,e,radius,groundLight,j);
      // Retain the contact ribbon and let the next pane pick up its energy.
      const contactRim=seal*(1-smooth((age-.43)/.105));
      const h=rise*(.08+rebound*1.35);
      const U=ring(a,h),V=ring(b,h);
      ray(m,U,V,.12,.12,contactRim,contactRim,0x377eff,0xffffff,5.8);
      band(m,ring(a,h*.27),ring(b,h*.27),V,U,0x3224ff,0x24cbff,0,0,contactRim*.37,contactRim*.37);
      ray(m,A,ring(a,5.1+rise),.124,.003,groundLight,0,0x398bff,0xfeffff,5.7);
    }
    const p=fade*ascend.power;
    if(p>.003){
      const U=ring(a,ascend.height,ascend.extent),V=ring(b,ascend.height,ascend.extent);
      const center=point(0,ascend.height+.105,0);
      // A transmissive closed square, distinct from the bottom rim.
      m.vertex(center,0x3c60e9,p*.075);
      m.vertex(U,0x8fddff,p*.24);
      m.vertex(V,0x92d6ff,p*.24);
      ray(m,U,V,.074,.074,p*.93,p*.93,0x489aff,0xf2ffff,4.7);
      const innerA=ring(a,ascend.height,.88*ascend.extent),innerB=ring(b,ascend.height,.88*ascend.extent);
      band(m,innerA,innerB,V,U,0x3b56c7,0xa6efff,0,0,p*.55,p*.55);
      const tail=Math.max(0,ascend.height-ascend.tail);
      band(m,ring(a,tail,ascend.extent),ring(b,tail,ascend.extent),V,U,0x3e30aa,0x64caff,0,0,p*.25,p*.25);
    }
    for(const layer of [1,2]){
      const echo=prismEchoBeat(age,layer),power=fade*echo.power;
      if(power<.004)continue;
      const U=ring(a,echo.height,echo.extent),V=ring(b,echo.height,echo.extent);
      const innerA=ring(a,echo.height,echo.extent*.84),innerB=ring(b,echo.height,echo.extent*.84);
      // A low-alpha cyan glass lip, with its directional glint travelling
      // along the existing square rather than covering the whole screen.
      const glint=.72+.28*Math.sin(age*12+j*Math.PI/2+layer*.6)**2;
      band(m,innerA,innerB,V,U,0x385bdd,0xa6f7ff,0,0,power*.57,power*.57);
      ray(m,U,V,.043,.043,power*glint,power,0x318cff,0xeaffff,4.1);
    }
  }
  if(release>.02){
    const wake=prismWakeBeat(age);
    for(let k=0;k<2;k++){
      const power=fade*wake.power;
      // Opposite ribbons curve outward around the same fixed impact.
      // Keep tessellation restrained and the center open for the actor.
      const line=(u:number,w=0)=>{
        const angle=u*TAU*.86+w*.15+wake.turn+k*Math.PI;
        const shape=Math.sin(Math.PI*u)**.7;
        const h=.22+rise*(.1+.71*u)*(.57+.43*rebound)+w*.50*shape;
        return ring(angle,h,.49+(.70*wake.extent-.24)*u+w*.20*shape);
      };
      const mask=(u:number)=>power*Math.sin(Math.PI*u)**.63;
      for(let j=0;j<32;j++){
        const a=j/32,b=(j+1)/32,fa=mask(a),fb=mask(b);
        const A=line(a),B=line(b),width=wake.width;
        band(m,line(a,-width),line(b,-width),B,A,0x283bc3,0x72d9ff,0,0,fb*.64,fa*.64);
        band(m,A,B,line(b,width*.52),line(a,width*.52),0x9fe5ff,0x7271f3,fa*.62,fb*.62,0,0);
        ray(m,A,B,.049,.038,fa,fb,0x315fff,0xc3ffff);
      }
    }
  }
  prismFloorTraces(m,e,radius,age);
  const impact=fade*Math.max(focus,release*.72);
  ray(m,point(0,fall+.22),point(0,fall+10.2),.15+.09*focus,.03,fade,0,0x1c5aff,0xeaffff,4.4);
  flare(m,P(0,.34),R,3.25,impact*.86,0x24ccff,0xeaffff,1.57);
  for(let i=0;i<13;i++){
    const a=seed01(i*7)*TAU,height=(.9+seed01(i*13)*4.37)*rebound;
    const r=.68+seed01(i*21)*.62;
    ray(m,ring(a,height,r),ring(a,height+1.55,r),.039,.002,release,0,0x4ab3ff);
  }
}

// A narrow follow-through curls underneath the second crossing. The
// loop belongs to the actual released stroke, not to the subsequent hero
// position. Its head unthreads into the two already-existing broad cuts.
export function secondReturnBeat(age:number){
  const u=clamp((age-.05)/.43);
  const power=smooth((age-.05)/.052)*(1-smooth((age-.24)/.24));
  return {u,power,head:smooth((age-.05)/.145),tail:smooth((age-.205)/.275),
    radius:1.13+.84*smooth(u/.74)};
}
export function secondReturnLoop(m:Mesh,e:WindEvent,age:number){
  if(age<.05||age>=.48)return;
  const {foot:P}=placement(e);
  const {power,head,tail,radius,u}=secondReturnBeat(age);
  if(power<.002)return;
  const point=(q:number,w:number):Point=>{
    const a=Math.PI*(.84+q*1.64),x=.46+Math.cos(a)*(radius+w);
    const h=1.30+Math.sin(a)*(.92+w)+.24*q;
    const d=.65+.70*Math.cos(a)+.77*u+.20*q;
    return P(x,Math.max(.11,h),d);
  };
  const mask=(q:number)=>power*Math.sin(Math.PI*q)**.66*smooth((head-q+.045)/.12)*smooth((q-tail+.07)/.16);
  for(let i=0;i<48;i++){
    const a=i/48,b=(i+1)/48,fa=mask(a),fb=mask(b);
    if(fa+fb<.004)continue;
    const A=point(a,0),B=point(b,0),w=.17*Math.sin(Math.PI*(a+b)*.5);
    band(m,point(a,-w),point(b,-w),B,A,0x2353d7,0x6ab7ff,0,0,fb*.32,fa*.32);
    ray(m,A,B,.025,.025,fa*.74,fb*.74,0x35a5ff,0xe3faff,3.8);
  }
}

export function prepareAt(combo:number,start:number){
  const before=combo===3?.492:.36;
  return start+attackDuration(combo)*attackImpactPhase(combo)-before;
}

export function drawStroke(m:Mesh,e:WindEvent,t:number){
  const age=t-(e.preparedAt??e.time);
  if(e.combo===3)crossing(m,e,age);
  else if(e.combo===4)verdict(m,e,age);
  else{
    crescent(m,e,age,false);
    if(e.combo===2){crescent(m,e,age,true);secondReturnLoop(m,e,age);}
  }
}
