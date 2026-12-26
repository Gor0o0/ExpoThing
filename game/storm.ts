import { clamp, Mesh, mix, type Point, TAU } from './mesh';
import { smooth } from './animation';
import type { WindEvent } from './effects';
import { band, flare, offset, ray, seed01 } from './light';

export const SKY_PULL=1.48;
export const INK_BEGIN=2.53;
export function stormBeat(t:number) {
  const close=smooth((t-.05)/.21)*(1-smooth((t-1.11)/.34));
  const lightning=smooth((t-.42)/.19)*(1-smooth((t-.72)/.52));
  const pull=smooth((t-SKY_PULL)/.38),white=smooth((t-1.53)/.12)*(1-smooth((t-1.87)/.22));
  const beam=smooth((t-1.60)/.25)*(1-smooth((t-2.53)/.12));
  const red=smooth((t-1.86)/.13);
  const energy=1-smooth((t-2.39)/.14);
  return {close,lightning,pull,white,beam,red,energy};
}

// A small concentrated light survives the cut from the close-up to the
// wide storm shot. Filaments race into the same actual tip before the
// broader pressure sheets reach full strength, then hand off to them.
export function pullPreludeBeat(t:number){
  if(t<SKY_PULL||t>=1.88)return {power:0,front:1};
  const u=smooth((t-SKY_PULL)/.235);
  return {power:(.58+.42*smooth((t-SKY_PULL)/.075))*(1-smooth((t-1.66)/.22)),front:1-.93*u};
}
// The scarlet charge turns the same pressure sheet into a folded ribbon:
// the outer edge rotates out of the picture plane, with opposite roll on
// alternate streams. The blue gathering phase stays geometrically intact.
export function stormSheetFold(u:number,k:number,t:number,red:number){
  const taper=Math.sin(Math.PI*clamp(u)*.86)**.64;
  return clamp(red)*(k===1?-1:1)*taper*(.24+.92*Math.sin(u*4.4+t*3.7+k*1.3));
}
// Two broad off-axis pressure curtains accumulate around the wide shot.
// A moving edge brings the pale wind inward while the crimson blade remains
// the dominant axis; fade completely before the deliberately hard ink cut.
export function stormCurtainBeat(t:number){
  const age=t-SKY_PULL;
  return {power:smooth((age-.045)/.23)*(1-smooth((t-2.31)/.22)),
    inward:smooth(age/.91), fold:smooth((t-1.86)/.37)};
}
// The wide-shot pressure ring has a bright travelling crest and a softer
// torn membrane on the inside. During the scarlet charge the light is
// swallowed by the storm instead of leaving two uniform cyan hoops.
export function stormRingProfile(t:number,a:number,k:number){
  const u=clamp((t-1.59-k*.12)/.77),red=smooth((t-1.86)/.13);
  const wave=.5+.5*Math.cos(a*2.7-t*9.3+k*1.1);
  const crest=.35+.65*Math.sin(a*3+t*4)**2;
  const twist=(.20+.62*red)*Math.sin(a*2+t*4+k*.8);
  return {u,crest,twist,fold:Math.sin(twist),spread:.88+.41*wave,
    brightness:(.72+.28*wave)*(1-.48*red),red};
}
// The close-shot blades descend on separate curved paths toward the
// raised weapon, rather than orbiting at a fixed radius. Their luminous
// wake follows behind each blade along its actual direction of motion.
export function stormBladeDescent(t:number,i:number){
  const start=.23+(i%3)*.045, u=smooth((t-start)/.98);
  const angle=TAU*(i+.22)/9+.31*u+.07*Math.sin(i*1.7);
  const radius=5.8+.55*Math.cos(i*2.4)-2.15*u;
  const height=7.1+.60*Math.sin(i*1.2)-2.88*u;
  const strength=smooth((t-start)/.22)*(1-smooth((t-1.10)/.35));
  return {angle,radius,height,strength,u};
}
// The close-shot halo is a torn cloud membrane, not a flat annulus.
// A moving crest rolls along each broken arm as the blades descend.
// Only the two soft shoulders change: the bright spine and lightning
// roots stay at their earlier world-space positions.
export function stormHaloProfile(t:number,u:number,k:number){
  const q=clamp(u),env=Math.sin(Math.PI*q)**.64;
  const transit=clamp((t-.18)/.94),head=.08+.84*transit;
  const crest=Math.exp(-((q-head-.10*Math.sin(k*2.1))**2)/.082)*env;
  const fold=env*(.44+.56*crest)*Math.sin(q*7.1-t*6.4+k*2.09);
  return {crest,fold,shoulder:.63+.93*env+.86*crest,
    inner:.80+.40*env+.42*crest,rim:.67+.33*crest};
}
function halo(m:Mesh,e:WindEvent,t:number){
  const {close,lightning}=stormBeat(t);
  if(close<.005)return;
  // Three arms of a torn halo with bright, asymmetric broken rims, high
  // enough that they frame the raised sword above the silhouette.
  const orbit=(a:number,r:number,h:number):Point=>[
    e.x+Math.sin(a)*r,e.y+h,e.z+Math.cos(a)*r
  ];
  for(let k=0;k<3;k++){
    const start=e.angle+k*TAU/3+.23*t;
    // Adjacent segments share one exact sampling knot. Reuse its
    // profile, positions and opacity without changing the triangle order.
    const sample=(u:number)=>{
      const a=start+u*1.95,profile=stormHaloProfile(t,u,k);
      const base=7.6+Math.sin(a*3+1.6*t)*.46,hh=6.70+.67*Math.sin(a*2+1.3*t);
      const P=(w:number)=>{
        const width=w*(w<0?profile.inner:profile.shoulder),roll=width*profile.fold;
        return orbit(a+.035*roll,base+width*.38+roll*1.23,
          hh+width*(1-.18*Math.abs(profile.fold)));
      };
      return {center:P(0),inner:P(-.88),outer:P(1.35),profile,mask:close*Math.sin(u*Math.PI)**.68};
    };
    let prev=sample(0);
    for(let i=0;i<42;i++){
      const a=i/42,next=sample((i+1)/42),fa=prev.mask,fb=next.mask;
      const A=prev.center,B=next.center,ca=prev.profile,cb=next.profile;
      band(m,prev.inner,next.inner,B,A,0x184aff,0x5debff,0,0,fb*(.36+.44*cb.crest),fa*(.36+.44*ca.crest));
      band(m,A,B,next.outer,prev.outer,0x6bfdff,0x1d42e0,fa*(.47+.49*ca.crest),fb*(.47+.49*cb.crest),0,0);
      ray(m,A,B,.075+.145*ca.crest*ca.rim,.075+.145*cb.crest*cb.rim,fa,fb,0x2cc9ff,0xedffff,4.7);
      prev=next;
      if(i%11===5){
        const power=lightning*fa;
        const seed=k*97+i*23,angle=start+a*1.95;
        // A torn, electrically lit halo has branching pressure cracks
        // rather than identical floating starbursts. The root is fixed
        // to the moving rim; the branches reach into the surrounding
        // sky and fade continuously before the wide shot.
        if(i===27)flare(m,A,[Math.cos(start),0,-Math.sin(start)],.94,power);
        else if(power>.005){
          const flicker=.66+.34*Math.sin(t*21+seed01(seed)*TAU)**2;
          const sign=seed01(seed+1)<.38?-1:1;
          const rad=7.6+Math.sin(angle*3+1.6*t)*.46,hh=6.70+.67*Math.sin(angle*2+1.3*t);
          const length=2.1+seed01(seed+2)*1.45,lean=sign*(.21+.28*seed01(seed+3));
          const endpoint=(u:number,wiggle:number)=>orbit(angle+lean*u+wiggle,
            rad-sign*length*u,hh-(1.26+seed01(seed+4)*.92)*u+.28*Math.sin(u*Math.PI*1.5));
          const B=endpoint(.35,sign*(.09+.055*Math.sin(t*11+seed))),C=endpoint(.68,-sign*(.12+.05*Math.sin(t*9+seed))),D=endpoint(1,.035*Math.cos(t*7+seed));
          const fork=orbit(angle+lean*.76-sign*.21,rad-sign*length*.54,hh-.64-.58*seed01(seed+5));
          const f=power*flicker;
          ray(m,A,B,.145,.084,f,f*.94,0x33b8ff,0xf5ffff,4.7);
          ray(m,B,C,.084,.056,f*.94,f*.79,0x398fff,0xe1ffff,4.4);
          ray(m,C,D,.056,.003,f*.79,0,0x536dff,0xd7faff,4);
          ray(m,B,fork,.041,.002,f*.68,0,0x408aff,0xd5faff,4);
        }
      }
    }
  }
  // The separate summoned blades descend through the cloud layer. The
  // tip and two bevels are filled facets; the wake extends behind the
  // same trajectory rather than suggesting unrelated straight streaks.
  for(let i=0;i<9;i++){
    const blade=stormBladeDescent(t,i),a=e.angle+blade.angle;
    const p=orbit(a,blade.radius,blade.height);
    const axis:Point=[.58*Math.sin(a),.78,.58*Math.cos(a)];
    const r:Point=[Math.cos(a),0,-Math.sin(a)];
    const tip=offset(p,axis,-1.16),heel=offset(p,axis,.20),hilt=offset(p,axis,.46);
    const f=close*blade.strength*(.75+.25*lightning);
    if(f<.005)continue;
    for(const side of [-1,1]){
      const flank=offset(heel,r,side*.19);
      m.vertex(flank,0x469cff,f*.88);m.vertex(tip,0xe5ffff,f);m.vertex(heel,0xf6ffff,f);
      ray(m,hilt,offset(hilt,r,side*.33),.045,.007,f*.85,f*.53,0x65dfff,0xcfffff,3.8);
    }
    ray(m,tip,offset(p,axis,.79),.042,.016,f,f*.65,0x44dfff,0xf7ffff,3.5);
    const wake=orbit(a-.13,blade.radius+1.32,blade.height+1.53);
    ray(m,hilt,wake,.049,.001,f*.87,0,0x528dff,0xa9f3ff,4.0);
  }
  for(let i=0;i<33;i++){
    const a=seed01(i*7)*TAU+.19*t,rad=4.5+seed01(i*17)*3.9;
    const u=(seed01(i*41)+t*.65)%1,h=8.5-u*8;
    const fade=Math.sin(u*Math.PI)*close*.58;
    ray(m,orbit(a,rad,h),orbit(a+.045,rad+.08,h+1.8),.013,.003,fade,0,0x83aaff);
  }
}

// The camera sees the pressure spiral edge-on at the gesture, then from
// above and to one side during the pull-back. The tip is supplied by the
// actual wrist matrix. Nothing in this mesh is positioned in screen pixels.
export function drawStorm(m:Mesh,e:WindEvent,t:number,side:number,swordTip?:Point){
  if(t<.095||t>=INK_BEGIN+.12)return;
  const {white,beam,red,energy,pull}=stormBeat(t);
  if(t<SKY_PULL){halo(m,e,t);return;}
  const angle=e.angle+side*1.03;
  const R:Point=[Math.cos(angle),0,-Math.sin(angle)];
  const F:Point=[Math.sin(angle),0,Math.cos(angle)];
  const O:Point=swordTip??[e.x,e.y+3.45,e.z];
  const P=(x:number,y:number,d=0):Point=>[O[0]+R[0]*x+F[0]*d,O[1]+y,O[2]+R[2]*x+F[2]*d];
  // The winds become separate curved pressure sheets converging on the
  // tip. Their leading edges sweep inward while the broad trailing edges
  // tear away. During the scarlet charge the sheets become violet shadows,
  // so the red blade is the unmistakable bright axis.
  const charge=smooth((t-1.49)/.19)*energy;
  const prelude=pullPreludeBeat(t);
  const drawIn=smooth((t-1.50)/.39);
  for(let k=0;k<3;k++){
    const start=[.54,3.54,1.58][k]+.17*(t-1.81);
    const section=(u:number)=>{
      const a=start+u*(k===2?-.25:.65)+.27*Math.sin(u*4.4+t*2+k);
      const r=u*(k===2?13:21),sa=Math.sin(a),ca=Math.cos(a);
      const taper=Math.sin(u*Math.PI*.82)**.72;
      const rag=.84+.18*Math.sin(u*17+k*2)+.10*Math.sin(u*31-t*5);
      const width=(k===2?3.75:3.05)*taper*(.74+white*.55+drawIn*.32);
      const inner=1.04+.10*Math.sin(u*9+k);
      const fold=stormSheetFold(u,k,t,red),cf=Math.cos(fold),sf=Math.sin(fold);
      const depth=-1.68*u+Math.sin(u*TAU+2*t+k)*u*2.15;
      const ribbon=(w:number)=>{
        const spread=w*width*(w>0?rag:inner),cross=spread*cf;
        return P(r*ca-cross*sa,r*sa+cross*ca,
          depth+w*w*.54*taper+spread*sf);
      };
      return {inner:ribbon(-1),center:ribbon(.03),ridge:ribbon(.86),outer:ribbon(1.13)};
    };
    const muted=mix(0x085cff,0x060218,red),lit=mix(0xe4ffff,0x191032,red);
    const edge=mix(0x5deaff,0x6559ce,red);
    const front=1.13-1.26*smooth((t-1.59)/.76);
    const pre=(u:number)=>prelude.power*(.25+.68*Math.exp(-((u-prelude.front)**2)/.085))*
      (.72+.28*Math.sin(Math.PI*u));
    const f=(u:number)=>clamp(charge *
      (.85+.22*Math.sin(Math.PI*clamp(u*.92+.04))) *
      (.88+.12*Math.exp(-((u-front)**2)/.027)));
    const sample=(u:number)=>{
      const alpha=f(u),crest=alpha*(.38+.62*Math.exp(-((u-front)**2)/.041))*(1-red*.64);
      return {...section(u),alpha,crest:Math.max(crest,pre(u))};
    };
    let prev=sample(0);
    for(let i=0;i<34;i++){
      const next=sample((i+1)/34),fa=prev.alpha,fb=next.alpha;
      band(m,prev.inner,next.inner,next.center,prev.center,muted,lit,fa*.20,fb*.20,fb,fa);
      band(m,prev.center,next.center,next.ridge,prev.ridge,lit,edge,fa,fb,fb*.72,fa*.72);
      band(m,prev.ridge,next.ridge,next.outer,prev.outer,edge,muted,fa*.72,fb*.72,0,0);
      ray(m,prev.ridge,next.ridge,.065,.047,prev.crest,next.crest,edge,mix(0xf4ffff,0x8c7cfa,red),3);
      prev=next;
    }
  }
  // At the periphery, broad wind surfaces curl in toward the sword in
  // different planes. Unlike the sharp ring and the blade-aligned sheets,
  // these soft surfaces describe the empty volume around the combatant.
  const curtain=stormCurtainBeat(t);
  if(curtain.power>.003){
    for(let k=0;k<2;k++){
      const a0=(k===0?-.44:2.60)+.17*curtain.inward;
      const section=(u:number)=>{
        const a=a0+(k===0?1.26:-1.17)*u+.10*Math.sin(u*4.5+t*2.7);
        const r=(7.1+u*19.4)*(1-.20*curtain.inward);
        const width=(2.65+1.15*u)*Math.sin(Math.PI*u)**.73;
        const twist=(k===0?1:-1)*(.27+.67*curtain.fold)*Math.sin(u*Math.PI*.85);
        const sa=Math.sin(a),ca=Math.cos(a),ct=Math.cos(twist),st=Math.sin(twist);
        const depth=-3.2-4.1*u+1.1*Math.sin(u*5.2+k);
        const path=(w:number):Point=>{
          const cross=w*width;
          return P(r*ca-cross*sa*ct,r*sa+cross*ca*ct,depth+cross*st);
        };
        return {inner:path(-1),ridge:path(-.10),shoulder:path(.47),outer:path(1)};
      };
      const f=(u:number)=>curtain.power*Math.sin(Math.PI*u)**.68*
        (.24+.36*Math.exp(-((u-(1.14-.99*curtain.inward))**2)/.115));
      const deep=mix(0x123dc2,0x211144,red),rim=mix(0x7be6ff,0x9871dc,red);
      const sample=(u:number)=>({...section(u),alpha:f(u)});
      let prev=sample(0);
      for(let j=0;j<24;j++){
        const next=sample((j+1)/24),fa=prev.alpha,fb=next.alpha;
        band(m,prev.inner,next.inner,next.ridge,prev.ridge,deep,rim,0,0,fb*.64,fa*.64);
        band(m,prev.ridge,next.ridge,next.shoulder,prev.shoulder,rim,rim,fa*.64,fb*.64,fb*.31,fa*.31);
        band(m,prev.shoulder,next.shoulder,next.outer,prev.outer,rim,deep,fa*.31,fb*.31,0,0);
        prev=next;
      }
    }
  }
  // An oblique, expanding shock ring around the blade, with a second
  // elliptic arc crossing behind it along a different plane.
  for(let j=0;j<2;j++){
    const u=clamp((t-1.59-j*.12)/.77);
    const radius=1.1+u*(j?10:17);
    const power=energy*smooth(u/.15)*(1-smooth((u-.61)/.39));
    if(power<.005)continue;
    const path=(a:number,w:number,cue:ReturnType<typeof stormRingProfile>):Point=>{
      const cross=w*cue.spread;
      const r=radius+cross*Math.cos(cue.twist)+.08*Math.sin(a*11+t*4)+.24*cue.u*Math.sin(a*5+t*4);
      const x=Math.cos(a)*r,y=Math.sin(a)*r*(j?.31:.57);
      const k=j?.36:.74;
      return P(x*Math.cos(k)-y*Math.sin(k),x*Math.sin(k)+y*Math.cos(k),
        Math.sin(a)*r*.38-.18+cross*cue.fold);
    };
    for(let i=0;i<80;i++){
      const a=i*TAU/80+t*.32,b=a+TAU/80;
      const A=stormRingProfile(t,a,j),B=stormRingProfile(t,b,j);
      const f=power*A.crest,g=power*B.crest;
      const edge=mix(j?0x657cff:0x25dfff,0x6853ac,A.red);
      const base=mix(0x202ae8,0x211144,A.red),lip=mix(0x1bc5ff,0x5b4aa4,A.red);
      // b=a+TAU/80 is not bitwise the next segment's a; share only
      // these two points within the segment, retaining the original math.
      const left=path(a,0,A),right=path(b,0,B);
      band(m,path(a,-1.5,A),path(b,-1.5,B),right,left,base,lip,0,0,.68*g*B.brightness,.70*f*A.brightness);
      ray(m,left,right,.115*A.spread,.10*B.spread,f,f,edge,mix(0xf0ffff,0xcac1f7,A.red),3.5);
      if(i%13===4)flare(m,left,R,.96,f,edge,mix(0xfffce4,0xded6ff,A.red),1.25);
    }
  }
  if(beam>.001){
    // Full-length bevel and offset cutting back, narrowing into the hand.
    const dist=12+pull*8;
    const shear=smooth((t-1.94)/.53);
    const w=3.48+1.98*white-1.76*shear;
    // The world incision goes away from the caster on the selected
    // cinematic side. Keep the sky blade on that corresponding screen
    // side instead of always drawing it toward upper-left.
    const dx=side*(-.66+.11*shear),dy=Math.sqrt(1-dx*dx);
    const S=(s:number,u:number,depth=0)=>P(dx*dist*u+dy*w*s*u,dy*dist*u-dx*w*s*u,depth*u);
    const palette=[0x24158f,0x4a92ff,0xc0ffff,0xffffff,0x67d9ff,0x6d80ff,0x24158f];
    const ruby=[0x05022a,0x2a0948,0xd20029,0xff0534,0xff6881,0x730535,0x17022d];
    const borders=[-1.25,-.78,-.32,.08,.23,.55,1.0];
    const depths=[-.27,.17,.42,.56,.52,.33,-.16];
    for(let i=0;i<6;i++){
      const A=S(borders[i],1,depths[i]),B=S(borders[i+1],1,depths[i+1]);
      const c=mix(palette[i],ruby[i],red),d=mix(palette[i+1],ruby[i+1],red);
      m.vertex(O,mix(c,d,.5),beam);m.vertex(A,c,beam);m.vertex(B,d,beam);
    }
    for(const i of [0,2,4,6])ray(m,O,S(borders[i],1,depths[i]),.010,.061,beam,beam,red>.4?0xf7246c:0x64baff);
    // A pressure front travels down the facets. The core overtakes it
    // during the last few frames, just before the graphic cut.
    const temper=smooth((t-2.27)/.22),front=1.15-temper*1.27;
    for(let i=0;i<27;i++){
      const a=i/27,b=(i+1)/27;
      const burn=(u:number)=>red*smooth((u-front+.18)/.21)*temper;
      const w1=.09+.86*burn(a),w2=.09+.86*burn(b);
      band(m,S(-w1,a,.73),S(-w2,b,.73),S(w2,b,.73),S(w1,a,.73),
        0xffc7e7,0xf5ffff,burn(a),burn(b),burn(b),burn(a));
      for(const s of [-1,1]){
        const trail=(u:number)=>S(s*(1.55+.28*Math.sin(u*9+3.46*t+s)+.10*Math.sin(u*37+18*t)),u,.86);
        const spark=(u:number)=>Math.pow(.5+.5*Math.cos(u*11+19*t+s),2)*beam*.86;
        ray(m,trail(a),trail(b),.028,.018,spark(a),spark(b),red>.4?0xfa477e:0x65eaff);
      }
    }
    for(const s of [-1,1]){
      ray(m,O,P(s*16,0,0),.048,.013,beam,beam*.26,red>.35?0xff658c:0x79cbff,0xfffaff,6);
      ray(m,O,P(0,s*7,0),.024,.004,beam,.05,0x76adff);
    }
  }
  // This is the same focus as the later flare, not a second flash.
  const seed=Math.max(charge,prelude.power*.82);
  flare(m,O,R,Math.max((.45+white*2.04)*(.64+pull*.36),prelude.power*.98),seed,0x45dfff,0xfffbe9,4.6);
}
