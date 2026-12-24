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
    const P=(u:number,w:number)=>{
      const a=start+u*1.95,r=7.6+Math.sin(a*3+1.6*t)*.46+w*.38;
      return orbit(a,r,6.70+.67*Math.sin(a*2+1.3*t)+w);
    };
    for(let i=0;i<42;i++){
      const a=i/42,b=(i+1)/42,mask=(u:number)=>close*Math.sin(u*Math.PI)**.68;
      const fa=mask(a),fb=mask(b);
      const A=P(a,0),B=P(b,0);
      band(m,P(a,-.88),P(b,-.88),B,A,0x184aff,0x5debff,0,0,fb*.51,fa*.51);
      band(m,A,B,P(b,1.35),P(a,1.35),0x6bfdff,0x1d42e0,fa*.70,fb*.70,0,0);
      ray(m,A,B,.12,.12,fa,fb,0x2cc9ff,0xedffff,4.7);
      if(i%11===5){
        const power=lightning*fa;
        flare(m,A,[Math.cos(start),0,-Math.sin(start)],1.35,power);
      }
    }
  }
  // Slim summoned swords fall along arcs through the cloud layer.
  // Their blades, guards and faceted tips are actual small solids.
  for(let i=0;i<9;i++){
    const a=e.angle+TAU*(i+.22)/9+.40*t;
    const p=orbit(a,4.2+.67*Math.cos(2*t+i),4.4+.88*Math.sin(t*3+i*1.2));
    const axis:Point=[.57*Math.cos(a),.84,-.57*Math.sin(a)];
    const r:Point=[Math.sin(a),0,Math.cos(a)];
    const tip=offset(p,axis,-1.03),hilt=offset(p,axis,.41);
    const v=offset(p,axis,.22);
    const f=close*(.64+.36*lightning);
    for(const s of [-1,1]){
      const flank=offset(v,r,s*.15);
      m.vertex(flank,0x3a70ff,f);m.vertex(tip,0xb0faff,f);m.vertex(v,0xffffff,f);
      ray(m,hilt,offset(hilt,r,s*.32),.041,.014,f,f,0x4c9aff);
    }
    ray(m,tip,offset(p,axis,.77),.047,.013,f,f,0x26dfff);
    ray(m,tip,offset(tip,axis,-1.0),.021,.001,f*.87,0,0x6bdfff);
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
    const ribbon=(u:number,w:number)=>{
      const a=start+u*(k===2?-.25:.65)+.27*Math.sin(u*4.4+t*2+k);
      const r=u*(k===2?13:21);
      const taper=Math.sin(u*Math.PI*.82)**.72;
      const rag=.84+.18*Math.sin(u*17+k*2)+.10*Math.sin(u*31-t*5);
      const width=(k===2?3.75:3.05)*taper*(.74+white*.55+drawIn*.32);
      const spread=w*width*(w>0?rag:1.04+.10*Math.sin(u*9+k));
      const fold=stormSheetFold(u,k,t,red),cross=spread*Math.cos(fold);
      return P(r*Math.cos(a)-cross*Math.sin(a),r*Math.sin(a)+cross*Math.cos(a),
        -1.68*u+Math.sin(u*TAU+2*t+k)*u*2.15+w*w*.54*taper+spread*Math.sin(fold));
    };
    const muted=mix(0x085cff,0x060218,red),lit=mix(0xe4ffff,0x191032,red);
    const edge=mix(0x5deaff,0x6559ce,red);
    const front=1.13-1.26*smooth((t-1.59)/.76);
    const pre=(u:number)=>prelude.power*(.25+.68*Math.exp(-((u-prelude.front)**2)/.085))*
      (.72+.28*Math.sin(Math.PI*u));
    const f=(u:number)=>clamp(charge *
      (.85+.22*Math.sin(Math.PI*clamp(u*.92+.04))) *
      (.88+.12*Math.exp(-((u-front)**2)/.027)));
    for(let i=0;i<34;i++){
      const a=i/34,b=(i+1)/34,fa=f(a),fb=f(b);
      band(m,ribbon(a,-1),ribbon(b,-1),ribbon(b,.03),ribbon(a,.03),
        muted,lit,fa*.20,fb*.20,fb,fa);
      band(m,ribbon(a,.03),ribbon(b,.03),ribbon(b,.86),ribbon(a,.86),
        lit,edge,fa,fb,fb*.72,fa*.72);
      band(m,ribbon(a,.86),ribbon(b,.86),ribbon(b,1.13),ribbon(a,1.13),
        edge,muted,fa*.72,fb*.72,0,0);
      const crest=(u:number)=>f(u)*(.38+.62*Math.exp(-((u-front)**2)/.041))*(1-red*.64);
      ray(m,ribbon(a,.86),ribbon(b,.86),.065,.047,Math.max(crest(a),pre(a)),Math.max(crest(b),pre(b)),edge,mix(0xf4ffff,0x8c7cfa,red),3);
    }
  }
  // At the periphery, broad wind surfaces curl in toward the sword in
  // different planes. Unlike the sharp ring and the blade-aligned sheets,
  // these soft surfaces describe the empty volume around the combatant.
  const curtain=stormCurtainBeat(t);
  if(curtain.power>.003){
    for(let k=0;k<2;k++){
      const a0=(k===0?-.44:2.60)+.17*curtain.inward;
      const path=(u:number,w:number):Point=>{
        const a=a0+(k===0?1.26:-1.17)*u+.10*Math.sin(u*4.5+t*2.7);
        const r=(7.1+u*19.4)*(1-.20*curtain.inward);
        const width=(2.65+1.15*u)*Math.sin(Math.PI*u)**.73;
        const cross=w*width;
        const twist=(k===0?1:-1)*(.27+.67*curtain.fold)*Math.sin(u*Math.PI*.85);
        return P(r*Math.cos(a)-cross*Math.sin(a)*Math.cos(twist),
          r*Math.sin(a)+cross*Math.cos(a)*Math.cos(twist),
          -3.2-4.1*u+1.1*Math.sin(u*5.2+k)+cross*Math.sin(twist));
      };
      const f=(u:number)=>curtain.power*Math.sin(Math.PI*u)**.68*
        (.24+.36*Math.exp(-((u-(1.14-.99*curtain.inward))**2)/.115));
      const deep=mix(0x123dc2,0x211144,red),rim=mix(0x7be6ff,0x9871dc,red);
      for(let j=0;j<24;j++){
        const a=j/24,b=(j+1)/24,fa=f(a),fb=f(b);
        band(m,path(a,-1),path(b,-1),path(b,-.10),path(a,-.10),deep,rim,0,0,fb*.64,fa*.64);
        band(m,path(a,-.10),path(b,-.10),path(b,.47),path(a,.47),rim,rim,fa*.64,fb*.64,fb*.31,fa*.31);
        band(m,path(a,.47),path(b,.47),path(b,1),path(a,1),rim,deep,fa*.31,fb*.31,0,0);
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
    const path=(a:number,w:number):Point=>{
      const r=radius+w+.08*Math.sin(a*11+t*4);
      const x=Math.cos(a)*r,y=Math.sin(a)*r*(j?.31:.57);
      const k=j?.36:.74;
      return P(x*Math.cos(k)-y*Math.sin(k),x*Math.sin(k)+y*Math.cos(k),
        Math.sin(a)*r*.38-.18);
    };
    for(let i=0;i<80;i++){
      const a=i*TAU/80+t*.32,b=a+TAU/80;
      const f=power*(.35+.65*Math.sin(a*3+t*4)**2);
      band(m,path(a,-1.5),path(b,-1.5),path(b,0),path(a,0),0x202ae8,0x1bc5ff,0,0,.68*f,.70*f);
      ray(m,path(a,0),path(b,0),.115,.10,f,f,j?0x657cff:0x25dfff);
      if(i%13===4)flare(m,path(a,0),R,.96,f);
    }
  }
  if(beam>.001){
    // Full-length bevel and offset cutting back, narrowing into the hand.
    const dist=12+pull*8;
    const shear=smooth((t-1.94)/.53);
    const w=3.48+1.98*white-1.76*shear;
    const dx=-.66+.11*shear,dy=Math.sqrt(1-dx*dx);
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
