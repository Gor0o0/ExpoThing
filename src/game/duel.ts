import { clamp, Mesh, type Point, TAU, mix } from './mesh';
import { attackDuration, attackImpactPhase, smooth } from './animation';
import type { WindEvent } from './effects';
import { band, flare, ray, seed01 } from './light';
import { placement, effectTerrainHeight as height } from './placement';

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
// A distinct silver cutting lip travels ahead of the translucent cyan
// face. The body still has its original width and lifetime, but daylight
// no longer makes the opening stroke read as one uniform luminous wedge.
export function openingEdgeProfile(age:number){
  const energy=openingCutMaterial(age).energy;
  return {inner:.27-.07*energy,shoulder:.37+.17*energy,edgeScale:1.04+.26*energy,halo:3.35+.40*(1-energy)};
}
// The second, returning blade reads as a short wide fan of cyan pressure
// at its own release. The leading diagonal stays narrow; this is the
// contrasting sheet in the two-cut silhouette, not a third attack.
// The leading diagonal of the second stroke leaves a thin, sharp
// silver-blue lamina before the broad returning cut intersects it.
// This profile changes only the existing pressure face, not the spine,
// timing, strike trajectory or the later independent return loop.
export function leadingCrossMaterial(age:number){
  const u=clamp(age/.59),rush=smooth(age/.055)*(1-smooth((u-.24)/.76));
  const peel=smooth((u-.25)/.58);
  return {width:(.72+.33*rush)*(1-.32*peel),inner:.24+.08*peel,
    shoulder:.40+.15*rush,edgeScale:1.04+.22*rush};
}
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
// The trailing pressure sheet curls down and away from the rising
// cutting edge. Its lower shoulder opens much wider than its upper tip;
// the two skirts roll in depth instead of appearing as a parallel card.
export function returningVeilContour(q:number,travel:number){
  const u=clamp(q),t=clamp(travel),envelope=Math.sin(Math.PI*u)**.8;
  const lower=1-smooth((u-.24)/.66);
  return {envelope,spread:(.40+.73*lower)*(.90+.10*t),
    sag:envelope*(.2+.65*lower)*(.55+.45*t),
    twist:Math.sin(Math.PI*(u*1.45-.18))*(.44+.56*t)};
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
  const silver=first?openingEdgeProfile(a):undefined;
  const lead=!first&&!second?leadingCrossMaterial(a):undefined;
  const tilt=first?material.tilt:second?returning.tilt:.77;
  const ct=Math.cos(tilt),st=Math.sin(tilt);
  const head=smooth((a+.018)/.127);
  const tail=smooth((u-.29)/.74);
  const fade=(.38+.62*smooth(a/.036))*(1-smooth((u-.55)/.45));
  const reach=2.82+1.06*(1-(1-u)**2);
  const cutKnot=(q:number)=>{
    const angle=(q-.5)*(first?2.16:2.70),sa=Math.sin(angle),ca=Math.cos(angle);
    const x=sense*reach*sa;
    const roll=(first?.29:second?-.30:.21)*(1-u)*sa;
    return {sa,ca,x,roll};
  };
  const at=(knot:ReturnType<typeof cutKnot>,w:number):Point=>{
    const {sa,ca,x,roll}=knot;
    // The feathered face twists in depth along the blade, rather than
    // sliding like a single flat card. Its original bright spine stays.
    const h=(first?-.53:second?.41:-.60)*(1-ca*1.51)+w*(1+.37*roll);
    const d=.77+3.89*a+.68*(1-ca)+.54*sa-w*(.73+roll);
    const drift=(first?-.68:second?.78:.16)*(1-u);
    return P(x*ct-h*st+drift,1.47+.47*u+x*st+h*ct,d);
  };
  const path=(q:number,w:number):Point=>at(cutKnot(q),w);
  const mask=(q:number)=>fade*smooth((head-q+.05)/.11)*smooth((q-tail+.09)/.18)*Math.sin(q*Math.PI)**.42;
  const w=(first?material.width:second?returning.width:lead!.width)*sense*(1-.64*u);
  const taper=(v:number)=>Math.sin(Math.PI*v)**(second?.64:.86)*(second?.55+.45*smooth(v/.68):.52+.48*Math.sin(Math.PI*v*.72));
  const inner=silver?.inner??lead?.inner??.38;
  const shoulder=silver?.shoulder??lead?.shoulder??(second?returning.shoulder:.55);
  const glow=first?material.face:second?returning.face:.91;
  const edgeScale=silver?.edgeScale??lead?.edgeScale??1;
  const lip=smooth(a/.065)*(1-smooth((u-.33)/.44));
  const offset=first?1.13+.16*material.energy:1.08,opacity=first?material.lip:.32;
  // All four surfaces and the bevel share each cross-section. Evaluate
  // the exact original path once per visible knot and reuse the endpoint
  // in the following segment; preserve the original emission order.
  const section=(q:number)=>{
    const knot=cutKnot(q),pressure=cutPressureProfile(q,head,tail,u),width=w*taper(q)*pressure.width;
    return {p:at(knot,0),inner:at(knot,inner*width),outer:at(knot,width),edge:at(knot,-.16*width),lip:at(knot,offset*width),pressure};
  };
  let fa=mask(0),last:ReturnType<typeof section>|undefined;
  for(let i=0;i<56;i++){
    const q=i/56,k=(i+1)/56,fb=mask(k);
    if(fa+fb<.004){fa=fb;last=undefined;continue;}
    const A=last??section(q),B=section(k);
    band(m,A.outer,B.outer,B.inner,A.inner,first?0x2053df:0x1745dd,first||second?0x22bdf4:0x159cf4,0,0,fb*shoulder,fa*shoulder);
    band(m,A.inner,B.inner,B.p,A.p,first||second?0x22bdf4:0x159cf4,first?0xe3ffff:second?0xbafaff:0xc9f5ff,fa*shoulder,fb*shoulder,fb*glow,fa*glow);
    band(m,A.edge,B.edge,B.p,A.p,0x307bf9,0xc8ffff,0,0,fb*.92,fa*.92);
    ray(m,A.p,B.p,A.pressure.edge*edgeScale,B.pressure.edge*edgeScale,fa*A.pressure.light,fb*B.pressure.light,first?0x62d9ff:0x19b7ff,0xf5ffff,silver?.halo??4.5);
    if(i>8&&i<46)ray(m,A.lip,B.lip,.009,.009,fa*lip*opacity,fb*lip*opacity,0x5ebdff,0xc7f7ff,2.4);
    fa=fb;last=B;
  }
  if(second){
    const veil=returningVeilBeat(a);
    if(veil.power>.003){
      // Offset the far shoulder along the existing slash; broad at the
      // leading half, feathering to nothing at both tips. In contrast
      // to the bright bevel, this surface is softly luminous and folded
      // in depth so it shows the volume travelling beyond the sword.
      const Q=(q:number,w:number):Point=>{
        const form=returningVeilContour(q,veil.travel);
        const depth=w*veil.spread*form.envelope*form.spread;
        const p=path(q,(.67+depth)*form.envelope*(1-.46*u));
        const curl=form.twist*veil.fold*depth;
        p[0]+=Math.sin(e.angle)*(.26+veil.travel*.67+curl);
        p[2]+=Math.cos(e.angle)*(.26+veil.travel*.67+curl);
        p[1]+=.14+(.16+veil.travel*.40)*form.envelope+depth*.18-
          form.sag*(.32+.46*Math.max(0,w));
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

// A travelling pulse carries a tapered pressure membrane behind the
// front, instead of a thin line with identical flat skirts. The centre
// is brighter and the leading shoulders bow out in world depth. q is
// distance from the tail, so the profile also reverses on the return.
export function gateTransitProfile(q:number){
  const u=clamp(q),tail=smooth(u/.27),head=smooth((u-.39)/.61);
  return {core:.024+.151*tail+.072*head,shoulder:.06+.58*tail+.24*head,
    depth:(.13+.16*head)*Math.sin(Math.PI*u),light:.12+.88*tail,edgeLight:.07+.34*tail};
}

// Compressed travelling wavefront rather than a camera-facing star.
// It is a thin beveled diamond across the corridor, tilted on the
// attack's world axes. The existing transit pulse supplies its lifetime.
export function gateTransitPane(m:Mesh,e:WindEvent,age:number,center:Point,power:number){
  const b=gateTransitBeat(age);
  if(e.combo!==3||b.power<.005||power<.005)return;
  const {R,F}=placement(e);
  const tilt=.48+.34*Math.sin(age*12.7),ct=Math.cos(tilt),st=Math.sin(tilt);
  const width=.44+.44*power,hh=.70+1.12*power,lean=.19*b.dir;
  const P=(u:number,v:number,d=0):Point=>[
    center[0]+R[0]*(d*b.dir+u*st+v*lean)+F[0]*u*ct,
    center[1]+v,center[2]+R[2]*(d*b.dir+u*st+v*lean)+F[2]*u*ct];
  const rim:Point[]=[P(0,hh),P(width,0),P(0,-hh),P(-width,0)];
  const front=P(0,0,.14),back=P(0,0,-.10);
  // A pale compressed edge and softly tinted 3D faces, narrower at the
  // tail. This replaces the previous flare, not an extra hit or beam.
  for(let i=0;i<4;i++){
    const a=rim[i],c=rim[(i+1)%4],f=power*(i%2?.84:1);
    m.vertex(front,0xf5ffff,f*.86);m.vertex(a,0x63bdff,f*.25);m.vertex(c,0x8cddff,f*.33);
    m.vertex(back,0x4470e8,f*.42);m.vertex(c,0x526ff4,f*.15);m.vertex(a,0x8ecfff,f*.22);
    ray(m,a,c,.038,.038,f*.92,f*.92,0x4598ff,0xeaffff,4.7);
  }
}

// The quiet aperture is a violet-glass volume rather than an equally
// bright second light source. Its own accent energises the facets and rim
// before the opposite aperture answers; the existing timing is unchanged.
export function apertureMaterial(age:number,side:number){
  const accents=apertureAccents(age);
  const energy=smooth((side<0?accents.left:accents.right)/.83);
  return {energy,rim:.48+.52*energy,face:.65+.35*energy};
}
// A gate contracts into a brilliant narrow pressure crystal at its own
// impact beat, then opens back into violet glass. The reference's white
// compressed side-panels read separately from the wide horizontal bridge.
export function apertureCompression(age:number,side:number){
  const a=apertureAccents(age),bright=side<0?a.left:a.right;
  const energy=smooth((bright-.24)/.76);
  return {energy,width:1-.39*energy,depth:1-.34*energy};
}
// Two distinct contour planes track each aperture's own energy: the
// outer silver bevel blooms away from the core while the inner ring
// folds toward the bright compressed crystal. Reuse the two existing
// four-edge rings rather than adding particles or another glow pass.
export function apertureRimProfile(age:number,side:number){
  const b=gateBeat(age),c=apertureCompression(age,side),m=apertureMaterial(age,side);
  const energy=m.energy,expand=energy*(1-.65*b.collapse);
  return {outer:1.26+.26*b.turn+.12*expand,
    outerDepth:-.22*expand,outerWidth:.021+.021*expand,
    inner:.71-.07*c.energy,innerDepth:.16*c.energy,innerWidth:.038+.012*c.energy,
    silver:expand,innerLight:c.energy};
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
// The focusing crystal is stretched along the bridge as a wave passes,
// then narrows and becomes tall at the return. The front and rear tips
// form a genuine translucent volume rather than a flat outlined diamond.
export function gateFocusShape(age:number){
  const beat=gateFocusBeat(age),transit=gateTransitBeat(age);
  const longitudinal=smooth((age-.11)/.09)*(1-smooth((age-.24)/.11));
  const compression=peak(age,.48,.073),returning=peak(age,.64,.082);
  const travel=transit.power*(.44+.56*Math.sin(Math.PI*transit.head));
  return {...beat,width:1.80*beat.scale*(1+.34*longitudinal+.18*travel-.30*compression),
    height:1.20*beat.scale*(1-.12*longitudinal+.44*compression+.17*returning),
    depth:.38+.34*beat.power+.19*travel,face:.11+.16*travel+.10*compression};
}
export function gateFocus(m:Mesh,e:WindEvent,age:number,h:number){
  const focus=gateFocusShape(age);
  if(e.combo!==3||focus.power<.008)return;
  const {point:P}=placement(e);
  const c=Math.cos(focus.twist),s=Math.sin(focus.twist);
  const V=(x:number,y:number,d=0)=>P(c*x+s*d,h+y,-s*x+c*d-.08);
  const power=focus.power;
  const vertex=(i:number)=>V(Math.sin(i*TAU/4)*focus.width,Math.cos(i*TAU/4)*focus.height);
  const front=V(0,0,-focus.depth),back=V(0,0,focus.depth);
  for(let i=0;i<4;i++){
    const a=vertex(i),b=vertex(i+1);
    // Replace each flat rim band by two faint triangular faces (same six
    // vertices). Alternating blue and pale bevels delineate depth without
    // hiding the moving hero, while the central crossing remains bright.
    const facet=(i%2?.62:1)*power*focus.face;
    m.vertex(a,0x2989ff,facet*.30);m.vertex(b,0x75bbff,facet*.55);m.vertex(front,0xc9f7ff,facet);
    m.vertex(b,0x4654d7,facet*.43);m.vertex(a,0x2989ff,facet*.24);m.vertex(back,0x778dec,facet*.66);
    ray(m,a,b,.035+.027*power,.035+.027*power,power,power,0x52d5ff,0xf5ffff,3.8);
    ray(m,a,back,.018,.009,.42*power,.16*power,0x5d7acb,0xb0eeff,2);
    ray(m,a,front,.015,.006,.42*power,.15*power,0x3da9fd,0xeaffff,2);
  }
  ray(m,V(0,-focus.height),front,.015,.048,.30*power,.75*power,0x368aff,0xf5ffff,3);
  ray(m,front,V(0,focus.height),.048,.015,.75*power,.27*power,0x368aff,0xf5ffff,3);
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
  // The refraction bows inward between the aperture tips. The bright
  // center bridge is untouched; the two outside edges now feather into
  // it instead of reading as an opaque rectangular wire frame.
  const span=(u:number)=>Math.sin(Math.PI*u);
  const local=(u:number,v:number,sign:number):Point=>{
    const f=span(u),fold=.26+.14*b.pulse;
    return P(b.spread*(2*u-1),h+ry*v*sign*(1-fold*f),
      .27*(2*u-1)*Math.sin(5.1*age)+f*(.21+.15*Math.sin(age*12))*sign*v);
  };
  for(const sign of [-1,1]){
    const r=(u:number,v:number)=>local(u,v,sign);
    const rim=(u:number)=>power*(.90-.62*span(u))*(.78+.22*b.pulse);
    const count=4;
    for(let i=0;i<count;i++){
      const a=i/count,c=(i+1)/count,fa=rim(a),fb=rim(c);
      band(m,r(a,.20),r(c,.20),r(c,.70),r(a,.70),0x4457d7,0x3666ef,power*.035,power*.035,fb*.14,fa*.14);
      band(m,r(a,.70),r(c,.70),r(c,1),r(a,1),0x3666ef,0x8bcfff,fa*.14,fb*.14,fb*.24,fa*.24);
    }
    // Same apex positions and total vertex count: two tapered rim halves
    // replace the old single flat edge and four redundant facet knots.
    const A=r(0,1),B=r(.5,1),C=r(1,1);
    ray(m,A,B,.042,.016,rim(0),rim(.5),0x478eff,0xd7faff,4);
    ray(m,B,C,.016,.042,rim(.5),rim(1),0x478eff,0xd7faff,4);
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

// Three strands of compressed wind wind around the same line that
// physically joins the two gates. They converge at the gate centres
// instead of continuing on a disconnected offset plane at either end.
export function gateCoilSection(e:WindEvent,age:number,k:number,u:number){
  const {point:P}=placement(e);
  const b=gateBeat(age),link=gateLinkBeat(age).power,q=clamp(u);
  const h=1.95+.19*b.open+.27*Math.sin(age*5.7);
  const envelope=Math.sin(Math.PI*q)**.72;
  const phase=k*TAU/3+TAU*(1.55*q-age*2.7);
  const radius=(.37+.35*link)*envelope;
  const depth=.27*(2*q-1)*Math.sin(5.1*age);
  const lift=.12*Math.sin(q*TAU-age*23)*Math.sin(Math.PI*q);
  const x=b.spread*(2*q-1);
  const y=h+lift+Math.sin(phase)*radius,z=depth+Math.cos(phase)*radius;
  const width=(.08+.24*link)*envelope;
  const wave=.62+.38*Math.cos(phase-age*8)**2;
  const power=link*envelope*wave;
  const edge=(w:number):Point=>P(x,y+Math.sin(phase)*w,z+Math.cos(phase)*w);
  return {center:P(x,y,z),inner:edge(-width),outer:edge(width),power,width};
}
export function gateCoilWind(m:Mesh,e:WindEvent,age:number){
  if(e.combo!==3||age<0||age>=1.05||gateLinkBeat(age).power<.009)return;
  for(let k=0;k<3;k++){
    let a=gateCoilSection(e,age,k,0);
    for(let i=1;i<=20;i++){
      const b=gateCoilSection(e,age,k,i/20),fa=a.power,fb=b.power;
      if(fa+fb>.004){
        band(m,a.inner,b.inner,b.center,a.center,0x2d35d2,0x6abaff,0,0,fb*.64,fa*.64);
        band(m,a.center,b.center,b.outer,a.outer,0xb5f8ff,0x417bdc,fa*.76,fb*.76,0,0);
        ray(m,a.center,b.center,.019+a.width*.066,.019+b.width*.066,fa,fb,0x419aff,0xe6ffff,3.8);
      }
      a=b;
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
    const compression=apertureCompression(age,s),hotFace=compression.energy,rims=apertureRimProfile(age,s);
    const intensity=fade*open,rx=1.29*(1-.21*collapse)*compression.width,ry=1.93+.24*pulse;
    const gate=(x:number,y:number,d=0)=>P(s*spread+Math.cos(twist)*x+Math.sin(twist)*d,
      h+y,-Math.sin(twist)*x+Math.cos(twist)*d+.27*s*Math.sin(5.1*age));
    if(intensity>.002){
      const front=gate(0,0,-.96*compression.depth),back=gate(0,0,.96*compression.depth);
      const vertex=(i:number,scale:number,d=0)=>gate(Math.sin(i*TAU/4)*rx*scale,Math.cos(i*TAU/4)*ry*scale,d);
      for(let j=0;j<4;j++){
        const a=vertex(j,1),b=vertex(j+1,1);
        const shell=intensity*material.face,rim=intensity*material.rim;
        m.vertex(back,mix(mix(0x241646,0x1e1dc1,charge),0x6ab9ff,hotFace),shell*(.66+.16*hotFace));
        m.vertex(a,mix(mix(0x483565,0x4654fd,charge),0x9fd9ff,hotFace),shell*(.30+.24*hotFace));
        m.vertex(b,mix(mix(0x36234f,0x3650f6,charge),0x6eaaff,hotFace),shell*(.16+.28*hotFace));
        m.vertex(front,mix(mix(0x332051,0x188aff,charge),0xf4ffff,hotFace),shell*(.48+bright*.40+.10*hotFace));
        m.vertex(a,mix(mix(0x68528c,0x19b9ff,charge),0xd3f7ff,hotFace),shell*(.14+.43*hotFace));
        m.vertex(b,mix(mix(0x8570b7,0x7affff,charge),0xf0ffff,hotFace),shell*(.33+.36*hotFace));
        ray(m,back,a,.016,.027,rim*.51,rim*.51,mix(0x6b5b95,0x6c7dff,charge),hot);
        ray(m,a,front,.028,.009,rim*.83,rim*.42,edge,hot);
        ray(m,a,b,.047+.076*bright,.047+.076*bright,rim,rim,edge,hot,5);
        ray(m,vertex(j,rims.outer,rims.outerDepth),vertex(j+1,rims.outer,rims.outerDepth),
          rims.outerWidth,.014+.013*rims.silver,rim*.74,rim*.51,mix(edge,0x98daff,rims.silver),mix(hot,0xfffff4,rims.silver));
        ray(m,vertex(j,rims.inner,rims.innerDepth),vertex(j+1,rims.inner,rims.innerDepth),
          rims.innerWidth,.033+.010*rims.innerLight,rim*.75,rim*.48,mix(mix(0x543a8c,0x314ffc,charge),0x6dafff,rims.innerLight),hot);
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
        const qa=j/7,qb=(j+1)/7,a=tail+(front-tail)*qa,b=tail+(front-tail)*qb;
        const pa=gateTransitProfile(qa),pb=gateTransitProfile(qb);
        const A=spine(a,0),B=spine(b,0),fa=power*pa.light,fb=power*pb.light;
        // Preserve the original segment activation threshold and draw budget.
        if(power*(.25+.75*qb)>=.003)ray(m,A,B,pa.core,pb.core,fa,Math.max(.003,fb),0x458fff,0xffffff,5.1);
        for(const sign of [-1,1]){
          const shoulder=(u:number,p:ReturnType<typeof gateTransitProfile>):Point=>{
            const v=spine(u,sign*p.shoulder);
            v[0]+=R[2]*p.depth*sign;v[2]-=R[0]*p.depth*sign;return v;
          };
          band(m,A,B,shoulder(b,pb),shoulder(a,pa),0x91e5ff,0x354fcd,fa*.84,fb*.84,power*pb.edgeLight,power*pa.edgeLight);
        }
      }
      gateTransitPane(m,e,age,spine(front,0),power);
    }
    gateCoilWind(m,e,age);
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

// The reference's descending pressure plate reads as one broad luminous
// surface, not four disconnected vertical rails. Concentrate the light on
// that moving horizontal plane only during approach; it thins before the
// impact so the suspended hero and subsequent rebound stay readable.
export function prismDescentPlate(age:number){
  const concentration=smooth((age-.068)/.095)*(1-smooth((age-.265)/.112));
  return {concentration,extent:.77+.18*concentration,
    center:.24+.52*concentration,rim:.48+.38*concentration,
    face:1-.37*concentration,rimHeight:.50+.80*concentration,rimBoost:.58*concentration};
}

// Release is a separate rising plane, starting just above the actual
// contact and thinning as it opens the view of the suspended caster.
export function prismReboundBeat(age:number){
  const u=smooth((age-.425)/.405);
  const power=smooth((age-.425)/.085)*(1-smooth((age-.69)/.28));
  return {height:.13+4.92*u,power,extent:.86+.12*u,tail:.18+.76*u};
}

// The returning slab feeds a short, second luminous floor beat as the
// main square rises. The already-existing ground mesh carries the glow,
// so there is no second damage event, extra plane or wider hit region.
export function prismReboundFlash(age:number){
  const pane=smooth((age-.47)/.09)*(1-smooth((age-.65)/.14));
  const floor=smooth((age-.54)/.075)*(1-smooth((age-.64)/.12));
  return {pane,floor};
}

// Two narrower wavefronts follow the original rising pane a fraction
// later. Each is a genuinely separate world-space pressure surface, with
// a fading inner bevel. They step upward instead of cloning the full cage.
export function prismEchoBeat(age:number,layer:number){
  const b=prismReboundBeat(age-.085*layer);
  const end=1-smooth((age-.79)/.18);
  return {height:b.height,power:b.power*end*(layer===1?.79:.60),
    extent:b.extent*(layer===1?.92:.76)};
}

// The follow-up pressure squares catch a broad silver-blue bevel
// as they rise. The light is strongest during their own independent
// launch, then narrows toward a translucent violet edge; the central
// hole stays open and the same two surfaces follow the old beat.
export function prismEchoMaterial(age:number,layer:number){
  const local=age-.085*layer;
  const body=smooth((local-.425)/.105)*(1-smooth((local-.65)/.25));
  return {inner:.84-.19*body,edge:.043+.034*body,bevel:.57+.27*body,
    face:mix(0x385bdd,0x5577ef,body),rim:mix(0xa6f7ff,0xe2faff,body)};
}

// Two wind sheets unwind around the descending prism on contact. The
// luminous seams are carried by a soft curved face, not a rigid hoop.
// Their radial extent and height run on the original release clock.
export function prismWakeBeat(age:number){
  const u=smooth((age-.37)/.38);
  const power=smooth((age-.36)/.12)*(1-smooth((age-.50)/.35));
  return {power,extent:.49+.34*u,width:.43+.47*u,turn:age*7};
}
// The release wakes open in broader sheets near their middle and curl
// away toward a fine trailing tip. The old centreline and number of
// triangles stay fixed; the change is solely to each ribbon's cross-section.
export function prismWakeProfile(u:number){
  const q=clamp(u),belly=Math.pow(Math.sin(Math.PI*q),.72),tip=smooth((q-.58)/.42);
  return {spread:.34+.66*belly,curl:.72+.65*tip,rim:.78+.22*belly};
}
// The contact of the fourth stroke briefly lights the sides of the raised
// square like a set of architectural pressure seams. Its thirteen existing
// vertical marks now rise in coordinated pairs from the actual floor glyph,
// rather than looking like randomly suspended sparks. Keep the release
// lifetime and ray budget; only geometry, width and palette are changed.
export function prismColumnPose(age:number,i:number){
  const travel=smooth((age-.425)/.34),corner=i<4,side=i<8&&!corner;
  const angle=corner?i*TAU/4:side?(i-4+.5)*TAU/4:seed01(i*7)*TAU;
  const radius=corner?.96:side?Math.SQRT1_2*.94:.35+.23*seed01(i*21);
  const start=(corner?.14:side?.20:.56)+travel*(corner?1.32:side?.98:1.55+.50*seed01(i*13));
  const length=(corner?3.92:side?2.45:1.20+seed01(i*13)*.7)*(1-.28*travel);
  const width=(corner?.075:side?.047:.033)*(1-.36*travel);
  return {angle,radius,start,end:start+length,width,corner,side};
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
// The ground seal sheds a travelling bevel as its descending face makes
// contact. A low sheet follows the actual terrain instead of a stationary
// neon line; on elevated supports the original bounded rim is retained.
export function prismFloorWake(age:number){
  const spread=smooth((age-.39)/.40),signal=prismFloorSignal(age);
  return {spread,radius:signal.inner+.86*spread,width:.035+.23*spread,
    power:signal.power*(1-.38*spread)};
}
export function prismFloorTraces(m:Mesh,e:WindEvent,radius:number,age:number){
  const {foot:P}=placement(e),signal=prismFloorSignal(age);
  if(signal.power<.003)return;
  const grounded=Math.abs(e.y-height(e.x,e.z))<.8;
  const point=(x:number,z:number):Point=>{const p=P(x,0,z);p[1]+=.14;return p;};
  const wake=prismFloorWake(age);
  for(let side=0;side<4;side++){
    const a=side*TAU/4,b=a+TAU/4;
    const sa=Math.sin(a),sb=Math.sin(b),ca=Math.cos(a),cb=Math.cos(b);
    // Each edge of a strip is shared by its next interval. Evaluate the
    // nine exact terrain points once per radius, without changing winding,
    // arithmetic order or the actual submitted triangle stream.
    const samples=(k:number)=>Array.from({length:9},(_,i)=>{
      const u=i/8;
      return point(radius*k*(sa*(1-u)+sb*u),radius*k*(ca*(1-u)+cb*u));
    });
    if(!grounded){
      const inner=samples(signal.inner);
      for(let i=0;i<8;i++)ray(m,inner[i],inner[i+1],.022,.022,signal.power*.77,signal.power*.77,0x68c8ff,0xe6ffff,3.8);
      continue;
    }
    const r=wake.radius,w=wake.width,light=wake.power;
    const crest=samples(r),bevel=samples(r-w*.19),tail=samples(r-w),outer=samples(r+w*.19);
    for(let i=0;i<8;i++){
      const A=crest[i],B=crest[i+1],C=bevel[i],D=bevel[i+1];
      band(m,tail[i],tail[i+1],D,C,0x365ce3,0x70cfff,0,0,light*.24,light*.24);
      band(m,C,D,B,A,0x70cfff,0xdfffff,light*.24,light*.24,light*.80,light*.80);
      band(m,A,B,outer[i+1],outer[i],0xdfffff,0x4ca8f8,light*.80,light*.80,0,0);
    }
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
    const sa=Math.sin(a),sb=Math.sin(b),ca=Math.cos(a),cb=Math.cos(b);
    // The triangular grid has only 45 distinct positions per sector
    // (192 emitted corners). Cache values only inside this sector/cast.
    // Vertices still arrive in the exact original order.
    const samples: {p:Point; color:number; weight:number}[][]=[];
    for(let i=0;i<=n;i++){
      const row: {p:Point; color:number; weight:number}[]=[];
      for(let k=0;k<=n-i;k++){
        const u=i/n,v=k/n,w=1-u-v;
        const x=radius*(sa*u+sb*v),z=radius*(ca*u+cb*v);
        let p:Point;
        if(grounded){
          p=P(x,0,z);
          // The northeast contour has a narrow raised shoulder. A small
          // smooth local margin covers the rendered grid's curvature between
          // patch vertices without increasing tessellation or lifting the
          // effect on the rest of the island.
          const shoulder=p[0]>32.4&&p[0]<44&&p[2]>-25.8&&p[2]<-14.4
            ?smooth((p[0]-32.4)/.6)*smooth((44-p[0])/.7)*smooth((p[2]+25.8)/.7)*smooth((-14.4-p[2])/.7):0;
          p[1]+=.12+.14*shoulder;
        }
        else p=P(x,.105+.015*w,z);
        const edge=u+v>0?mix(0x29baff,0x8defff,v/(u+v)):0xd9f8ff;
        row.push({p,color:mix(0xd9f8ff,edge,u+v),weight:light*(.54*w+.46*u+.35*v)});
      }
      samples.push(row);
    }
    const emit=(i:number,k:number)=>{
      const sample=samples[i][k];
      m.vertex(sample.p,sample.color,sample.weight);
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
  const curtain=prismCurtainBeat(age),ascend=prismReboundBeat(age),plate=prismDescentPlate(age);
  const rebound=smooth((age-.425)/.34);
  const focus=peak(age,.371,.073),breakup=smooth((age-.565)/.31);
  const radius=3.12+.40*build+.89*breakup;
  const ring=(angle:number,h:number,k=1)=>P(Math.sin(angle)*radius*k,h+.105,Math.cos(angle)*radius*k);
  const seal=fade*(focus+.74*release);
  const groundLight=seal*(1-.56*smooth((age-.40)/.19));
  const flash=prismReboundFlash(age);
  const floorLight=Math.max(groundLight,fade*flash.floor*1.30);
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
      const face=curtain.face*fade*plate.face;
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
      const middle=point(0,fall+.113,0),strength=plate.concentration;
      m.vertex(middle,mix(0x4989ff,0xd5f3ff,strength),slab*plate.center);
      m.vertex(ring(a,fall+.045,plate.extent),mix(0x6ab8ff,0xc0eaff,strength),slab*plate.rim);
      m.vertex(ring(b,fall+.045,plate.extent),mix(0x92caff,0xe9f9ff,strength),slab*plate.rim);
      ray(m,ring(a,fall+.16,plate.extent),ring(b,fall+.16,plate.extent),.036,.036,slab*.88,slab*.88,0x629fff,0xf4ffff,3.8);
      // The short vertical luminous band travels with the actual slab.
      const ribbon=Math.max(curtain.contact,plate.rimBoost)*fade;
      band(m,a0,b0,ring(b,fall+plate.rimHeight),ring(a,fall+plate.rimHeight),mix(0x9fe5ff,0xe5faff,strength),0x5577ef,ribbon*.75,ribbon*.75,0,0);
      ray(m,a0,a1,.045,.009,edgePower,0,0x449eff);
      const rimWidth=.135+.055*strength;
      ray(m,a0,b0,rimWidth,rimWidth,edgePower,edgePower,0x247aff,0xf6ffff,5.3);
      ray(m,ring(a,fall+.22),ring(b,fall+.22),.021,.021,.78*edgePower,.78*edgePower,0x5a77ff);
      if(fall>.1)ray(m,A,a0,.025,.013,.59*edgePower,.8*edgePower,0x976fff);
      if(j===0||j===3)band(m,A,B,b0,a0,0x3661ef,0x34c7ff,0,0,edgePower*.18,edgePower*.18);
    }
    if(seal>.002){
      prismGroundPatch(m,e,radius,floorLight,j);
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
      m.vertex(center,mix(0x3c60e9,0xc0f4ff,flash.pane),p*(.075+.25*flash.pane));
      m.vertex(U,mix(0x8fddff,0xd4ffff,flash.pane),p*(.24+.20*flash.pane));
      m.vertex(V,mix(0x92d6ff,0xd4ffff,flash.pane),p*(.24+.20*flash.pane));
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
      const material=prismEchoMaterial(age,layer);
      const innerA=ring(a,echo.height,echo.extent*material.inner),innerB=ring(b,echo.height,echo.extent*material.inner);
      // The glass lip brightens into a wider face on its own beat. The
      // edge stays at the same light activation threshold and draw order.
      const glint=.72+.28*Math.sin(age*12+j*Math.PI/2+layer*.6)**2;
      band(m,innerA,innerB,V,U,material.face,material.rim,0,0,power*material.bevel,power*material.bevel);
      ray(m,U,V,material.edge,material.edge,power*glint,power,0x318cff,0xeaffff,4.1);
    }
  }
  if(release>.02){
    const wake=prismWakeBeat(age);
    for(let k=0;k<2;k++){
      const power=fade*wake.power;
      // Opposite ribbons curve outward around the same fixed impact.
      // Keep tessellation restrained and the center open for the actor.
      const line=(u:number,w=0)=>{
        const section=prismWakeProfile(u),shape=Math.sin(Math.PI*u)**.7;
        const angle=u*TAU*.86+w*.26*section.curl*shape+wake.turn+k*Math.PI;
        const h=.22+rise*(.1+.71*u)*(.57+.43*rebound)+w*.67*shape*section.curl;
        return ring(angle,h,.49+(.70*wake.extent-.24)*u+w*.42*shape*section.spread);
      };
      const mask=(u:number)=>power*Math.sin(Math.PI*u)**.63;
      for(let j=0;j<32;j++){
        const a=j/32,b=(j+1)/32,fa=mask(a),fb=mask(b);
        const A=line(a),B=line(b),width=wake.width;
        const ra=prismWakeProfile(a).rim,rb=prismWakeProfile(b).rim;
        band(m,line(a,-width),line(b,-width),B,A,0x354ad1,0x9ce8ff,0,0,fb*.68*rb,fa*.68*ra);
        band(m,A,B,line(b,width*.62),line(a,width*.62),0xc4f5ff,0x686eea,fa*.66*ra,fb*.66*rb,0,0);
        ray(m,A,B,.049,.038,fa,fb,0x315fff,0xc3ffff);
      }
    }
  }
  prismFloorTraces(m,e,radius,age);
  const impact=fade*Math.max(focus,release*.72);
  ray(m,point(0,fall+.22),point(0,fall+10.2),.15+.09*focus,.03,fade,0,0x1c5aff,0xeaffff,4.4);
  flare(m,P(0,.34),R,3.25,impact*.86,0x24ccff,0xeaffff,1.57);
  for(let i=0;i<13;i++){
    const c=prismColumnPose(age,i);
    ray(m,ring(c.angle,c.start,c.radius),ring(c.angle,c.end,c.radius),c.width,.002,release,0,
      c.corner?0x459bff:c.side?0x5caaff:0x8879ed,0xeaffff,4.35);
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
// The returning loop in the reference briefly thickens around its lower
// sweep, then unthreads into the existing crossing blades. Width and
// light move together, so the loop is a curled ribbon rather than a wire.
export function secondReturnProfile(q:number,head:number,tail:number){
  const progress=clamp((q-tail)/Math.max(.055,head-tail));
  const lower=.30+.70*Math.max(0,-Math.sin(Math.PI*(.84+q*1.64)));
  const envelope=Math.sin(Math.PI*clamp(q))**.72;
  const crest=smooth(progress/.31)*(1-smooth((progress-.82)/.18));
  return {width:envelope*(.13+.40*lower*crest),edge:.018+.036*lower*crest,light:.62+.35*crest};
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
    const A=point(a,0),B=point(b,0),pa=secondReturnProfile(a,head,tail),pb=secondReturnProfile(b,head,tail);
    band(m,point(a,-pa.width),point(b,-pb.width),B,A,0x215edc,0x7deaff,0,0,fb*pb.light*.69,fa*pa.light*.69);
    ray(m,A,B,pa.edge,pb.edge,fa*pa.light,fb*pb.light,0x3cdcff,0xeaffff,3.8);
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
