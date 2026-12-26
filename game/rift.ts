import type { WindEvent } from './effects';
import { smooth, ULT_DURATION, ULT_IMPACT } from './animation';
import { effectTerrainHeight as height } from './placement';
import { clamp, Mesh, mix, type Point, TAU } from './mesh';
import { band, flare, ray, seed01, splinter } from './light';

export const RIFT_LENGTH=26;
export const RIFT_LIFE=1.62;
export const WORLD_RETURN=3.42;

// Shared by the shader, the set of fractures, the camera and refraction.
// Distance is measured from the immutable cast origin, never from the player.
export function riftBeat(age:number){
  const front=RIFT_LENGTH*smooth(age/.205);
  const open=smooth(age/.125)*(1-smooth((age-.58)/.88));
  const light=smooth(age/.055)*(1-smooth((age-.43)/.93));
  const strike=Math.exp(-((age-.115)**2)/.009)*smooth(age/.055);
  const recoil=smooth(age/.09)*(1-smooth((age-.10)/.51));
  return {front,open,light,strike,recoil};
}
// A brief second focal beat when the real rupture reaches the dominant
// aperture. The line first cuts the ground; then the opening emits light.
export function riftApertureBeat(age:number){
  const front=riftBeat(age).front,d=7.45;
  const power=smooth((age-.075)/.065)*(1-smooth((age-.185)/.24))*smooth((front-d)/1.8);
  const unfold=smooth((age-.053)/.22);
  return {power,d,height:3.29*(.72+.69*unfold)*.98,
    radius:1.04+4.40*smooth((age-.065)/.18)};
}
// The dominant aperture unfolds a nested beveled frame. Its inner
// shoulder pulls back toward the cut; the outer shoulder comes forward
// as the light settles. The original bright corner positions stay fixed.
export function riftApertureProfile(elapsed:number,edge:number){
  const open=smooth(elapsed/.24);
  const settle=smooth((elapsed-.26)/.40);
  const crest=.5+.5*Math.cos(edge*Math.PI*.5-elapsed*8.2);
  return {inner:.84-.15*open,outer:1.08+.055*open,
    inset:.92-.047*open,depth:.34*open*(1-.45*settle),
    light:.58+.27*crest*(1-.25*settle)};
}
// The large fracture faces dissolve first. Their existing vertical light
// ribs linger briefly, then retract upward as the pressure leaves the wound.
export function riftShaftTail(elapsed:number){
  const power=.52*smooth((elapsed-.56)/.17)*(1-smooth((elapsed-.98)/.42));
  const retract=smooth((elapsed-.80)/.56);
  return {power,retract};
}
// The fracture's narrow residual light rises with a small positional
// delay once the main eruption has passed. A tall, almost white thread
// remains over the incision as normal camera control returns, then lifts
// from the ground and dissolves. This reuses the old ten shaft rays.
export function riftAfterShaft(age:number,index:number){
  const after=age-ULT_IMPACT,q=seed01(index*7);
  const form=smooth((after-.72-.13*q)/.28);
  const withdraw=smooth((after-1.83-.13*q)/.91);
  return {form,withdraw,height:((.6+q*3.1)*(1-form)+(3.8+q*5.2)*form)*(1-smooth((after-2.58)/.57)),
    start:form*withdraw*.74,opacity:1+.16*form-.52*withdraw};
}
export function lineSpace(e:Pick<WindEvent,'x'|'y'|'z'|'angle'>){
  const dx=Math.sin(e.angle),dz=Math.cos(e.angle);
  const elevated=Math.abs(height(e.x,e.z)-e.y)>.80;
  const R:Point=[dz,0,-dx],F:Point=[dx,0,dz];
  function point(d:number,w:number,h:number):Point{
    const x=e.x+dx*d+dz*w,z=e.z+dz*d-dx*w;
    return [x,(elevated?e.y:Math.max(e.y-1.6,height(x,z)))+h,z];
  }
  return {R,F,point,elevated};
}

// A single, held line split through the frozen world. The distant seal gives
// it a visible vanishing point even when the island falls away beyond a hill.
export function drawSeam(m:Mesh,e:WindEvent,age:number){
  if(age<WORLD_RETURN||age>=ULT_DURATION+1.35)return;
  const {R,point:P}=lineSpace(e);
  const draw=smooth((age-WORLD_RETURN)/.115),after=age-ULT_IMPACT;
  const pre=draw*(1-smooth(after/.14));
  const scar=smooth(after/.39)*(1-smooth((age-ULT_DURATION-.12)/1.23));
  const power=Math.max(pre,scar);
  if(power<.004)return;
  const length=24.6*draw;
  const focus=P(19,0,2.4);
  const weight=pre*(1-.5*smooth((age-WORLD_RETURN-.09)/.18));
  // Preserve the frozen incision and the first explosion exactly.
  // After the large fragments disperse, the same incision becomes a
  // clean white-blue residual streak, readable in the restored daylight.
  const residual=scar*smooth((after-.65)/.36);
  for(let i=0;i<48;i++){
    const d=i*length/48,b=(i+1)*length/48;
    const high=(x:number)=>.13+pre*(.29+x*.064)+residual*.10;
    const a=P(d,0,high(d)),c=P(b,0,high(b));
    const w=.019+.065*pre*(1-smooth((age-WORLD_RETURN-.09)/.18));
    const taper=(x:number)=>1-smooth((x-22.1)/2.5);
    const wa=w+.058*residual*taper(d),wb=w+.058*residual*taper(b);
    ray(m,a,c,wa,wb,power,power,pre>.1?0xc1faff:mix(0x168cff,0x42c8ff,residual),0xeaffff,4.2);
    // A soft surface reflection, following each bank independently of
    // the camera. It vanishes with the existing scar, not a second hit.
    if(residual>.015){
      const spread=.38+residual*.36;
      const fa=residual*taper(d),fb=residual*taper(b);
      for(const side of [-1,1]){
        band(m,P(d,0,.065),P(b,0,.065),P(b,side*spread,.065),P(d,side*spread,.065),
          0x54b8ff,0x134ec9,fa*.34,fb*.34,0,0);
      }
    }
    if(pre>.02){
      const offset=1.44+Math.sin(d*.52)*.052;
      for(const s of [-1,1])ray(m,P(d,s*offset,.09),P(b,s*offset,.09),.014,.014,weight*.87,weight*.87,0x71bfff,0xf5ffff,2);
    }
    if(i%5===1&&scar>.06){
      const q=seed01(i*7),tail=riftAfterShaft(age,i);
      const old=(.6+q*3.1)*(1-smooth((after-1.15)/1.72));
      const h=old*(1-tail.form)+tail.height*tail.form,base:[number,number,number]=[a[0],a[1]+h*tail.start,a[2]];
      const w=.025+.008*tail.form*(1-tail.withdraw),f=Math.min(1,scar*.91*tail.opacity);
      ray(m,base,[a[0],a[1]+h,a[2]],w,.002,f,tail.form*.16*f,mix(0x348bff,0x9fe5ff,tail.form),mix(0xf0ffff,0xf5ffff,tail.form));
    }
  }
  // The afterimage trails a little behind the initial cast point, so
  // a camera returning directly behind the actor no longer foreshortens
  // the entire scar into their silhouette. It carries no gameplay event.
  if(residual>.015){
    const tail=4.8*smooth((after-.65)/.55);
    for(let i=0;i<16;i++){
      const d=-tail*(16-i)/16,b=-tail*(15-i)/16;
      const fa=residual*smooth(i/8),fb=residual*smooth((i+1)/8);
      const w=.019+.058*residual;
      ray(m,P(d,0,.13+residual*.10),P(b,0,.13+residual*.10),
        w,w,fa,fb,mix(0x168cff,0x42c8ff,residual),0xeaffff,4.2);
      const spread=.38+residual*.36;
      for(const side of [-1,1]){
        band(m,P(d,0,.065),P(b,0,.065),P(b,side*spread,.065),P(d,side*spread,.065),
          0x54b8ff,0x134ec9,fa*.34,fb*.34,0,0);
      }
    }
  }
  if(pre>.02){
    const base=P(19,0,0)[1];
    const center=base+2.4;
    for(let k=0;k<2;k++){
      const radius=k===0?1.22:1.04;
      const path=(a:number):Point=>[focus[0]+R[0]*Math.cos(a)*radius,center+Math.sin(a)*radius,focus[2]+R[2]*Math.cos(a)*radius];
      for(let j=0;j<28;j++){
        const a=j*TAU/28+age*.64;
        if(k===1&&j%7<2)continue;
        ray(m,path(a),path(a+TAU/28),.062,.062,pre*.89,pre*.89,0x98caff);
      }
    }
    flare(m,focus,R,1.30,pre,0x9befff,0xffffff,3.8);
    flare(m,P(.55,0,.82),R,.96,pre*(.55+.45*(1-smooth((age-WORLD_RETURN-.10)/.30))),0xd6e8ff,0xfffffb,2.3);
  }
}

// A travelling rolled pressure face: the cut opens first, then its two
// banks curl outward in world space. This uses the same immutable front,
// lifetime and local terrain anchors as the old fracture strip.
export function riftBankBeat(age:number,d:number,side:number,front:number,light:number){
  const u=age-d*.007;
  const push=1-(1-clamp(u/.92))**2;
  const wave=.5+.5*Math.sin(d*.91+u*5.2+side*.21);
  const surge=smooth(u/.15)*(1-smooth((u-.34)/.48));
  const width=1.04+push*(2.88+wave*1.03)+.36*surge;
  const h=(.38+1.90*wave+.34*Math.sin(d*1.41+side))*smooth(u/.215)*(1-smooth((u-.39)/.94));
  const f=light*smooth(u/.105)*smooth((front-d)/1.9)*smooth(d/1.28);
  return {width,h:Math.max(0,h),f,surge,wave};
}
function drawBanks(m:Mesh,P:ReturnType<typeof lineSpace>['point'],age:number,front:number,light:number){
  if(light<.004)return;
  for(const s of [-1,1]){
    const sample=(i:number)=>{
      const d=.12+i*.31;
      const b=riftBankBeat(age,d,s,front,light);
      const {width,h,f,surge,wave}=b;
      const top=P(d,s*width,.25+h);
      const knee=P(d,s*(width*.56),.15+h*.23);
      const shoulder=P(d,s*(width*.81),.17+h*.77);
      const curl=P(d,s*(width+.25+.24*wave*surge),.20+h*(.80+.08*wave));
      const outer=P(d,s*(width+.60+.36*surge),.13+h*.24);
      const shore=P(d,s*(.42+.3*wave),.32+Math.sin(d*6)*.07);
      return {knee,shore,shoulder,top,curl,outer,f,surge};
    };
    let a=sample(0);
    for(let i=1;i<=61;i++){
      const b=sample(i);
      if(a.f+b.f>.01){
        // Broad translucent face with a steep cyan bevel; the outer sheet
        // rolls down and disappears instead of ending in a jagged edge.
        band(m,a.shore,b.shore,b.knee,a.knee,0x2435db,0x296bd7,a.f*.18,b.f*.18,b.f*.38,a.f*.38);
        band(m,a.knee,b.knee,b.shoulder,a.shoulder,0x2669d8,0x5bcaff,a.f*.38,b.f*.38,b.f*.64,a.f*.64);
        band(m,a.shoulder,b.shoulder,b.top,a.top,0x57c2fc,0xd5fcff,a.f*.64,b.f*.64,b.f*.94,a.f*.94);
        band(m,a.top,b.top,b.curl,a.curl,0x99f8ff,0x488bff,a.f*.85,b.f*.85,b.f*.38,a.f*.38);
        band(m,a.curl,b.curl,b.outer,a.outer,0x447bef,0x332acb,a.f*.38,b.f*.38,0,0);
        const spark=seed01(i+7*s);
        const peak=.42+.47*Math.max(a.surge,b.surge);
        ray(m,a.top,b.top,.024,.021,a.f*peak,b.f*peak,0x3f9cff,0xe4ffff,4.6);
        if(spark>.73){
          const tip:Point=[b.knee[0],b.knee[1]+.2,b.knee[2]];
          const crack:Point=[(tip[0]+a.top[0])*.5+.26*s,(tip[1]+a.top[1])*.5,(tip[2]+a.top[2])*.5+.19];
          ray(m,a.top,crack,.019,.011,a.f*.39,b.f*.66,0x526dff,0xc0eaff,4);
          ray(m,crack,tip,.012,.005,b.f*.66,b.f*.22,0x355dff,0x66ccff,5);
        }
      }
      a=b;
    }
  }
}

// Airborne pressure rolls away from the luminous incision in a broad
// curved wake. It is not a copy of the ground crack or a taller light
// shaft: each sheet has an independent delay, folded edge and soft end.
export function riftAirWakeBeat(age:number,d:number,k:number){
  const local=age-(.055+d*.008+.018*(k%3));
  const travel=smooth(local/.46);
  const fade=smooth(local/.085)*(1-smooth((local-.22)/.42));
  const reach=riftBeat(age).front;
  return {travel,power:fade*smooth((reach-d)/1.8),head:smooth(local/.23),
    tail:smooth((local-.22)/.41),spread:2.20+5.90*travel,lift:1.15+3.10*travel};
}
export function drawRiftAirWake(m:Mesh,e:WindEvent,age:number){
  if(age<.055||age>=1.05)return;
  const {point:P}=lineSpace(e);
  for(let k=0;k<8;k++){
    const side=k%2?-1:1,d=4.10+Math.floor(k/2)*3.80+(side<0?.90:0),b=riftAirWakeBeat(age,d,k);
    if(b.power<.004||b.head<=b.tail)continue;
    const seed=seed01(k*37+e.id*17),yaw=seed*.75-.28;
    // Asymmetrical rolling sheet, wider at mid-span. The far head moves
    // laterally then thins; the trailing edge lifts into its own curl.
    const opacity=(u:number)=>b.power*Math.sin(Math.PI*u)**.64*smooth((b.head-u+.06)/.14)*smooth((u-b.tail+.08)/.19);
    // Each cross section uses one angular evaluation. Adjacent strips share
    // positions; skip inactive segments just as before.
    const sections=new Map<number,ReturnType<typeof section>>();
    function section(i:number){
      const u=i/16,shape=Math.sin(Math.PI*u)**.76;
      const swirl=(u*1.48-b.travel*.55)*Math.PI*2+k*.63,cs=Math.cos(swirl),sn=Math.sin(swirl);
      const Q=(w:number):Point=>{
        const spread=.48+b.spread*u+(.24+.63*b.travel)*shape*cs+w*.84*shape;
        const advance=3.10*u+shape*(yaw+1.02*sn)+w*.62*shape;
        const rise=.20+b.lift*(.23+.77*u)*shape+w*(.57+.20*sn)*shape;
        return P(d+advance,side*spread,Math.max(.26,rise));
      };
      return {inner:Q(-1.32),ridge:Q(.23),outer:Q(1.08),bevel:Q(.06)};
    }
    const at=(i:number)=>{let p=sections.get(i);if(!p){p=section(i);sections.set(i,p);}return p;};
    let fa=opacity(0);
    for(let i=0;i<16;i++){
      const fb=opacity((i+1)/16);
      if(fa+fb>=.004){
        const A=at(i),B=at(i+1);
        band(m,A.inner,B.inner,B.ridge,A.ridge,0x293baa,0x64b8e9,0,0,fb*.61,fa*.61);
        band(m,A.ridge,B.ridge,B.outer,A.outer,0x92e5ff,0x3455bf,fa*.61,fb*.61,0,0);
        // Same single tapered bevel on the sheet, bounded mobile mesh cost.
        if(i>1&&i<14)band(m,A.bevel,B.bevel,B.ridge,A.ridge,0x6bbaff,0xd3f4ff,0,0,fb*.72,fa*.72);
      }
      fa=fb;
    }
  }
}

// Residual fissures fan away from the original incision instead of
// sending another radial attack out of the caster. Each terminates as a
// thin, broken reflection on the same terrain before the main scar fades.
export function riftFissureBeat(age:number,d:number,k:number){
  const local=age-(.15+.009*d+.022*(k%3));
  const head=smooth(local/.25),tail=smooth((local-.40)/.48);
  const power=smooth(local/.09)*(1-smooth((local-.43)/.48));
  return {head,tail,power};
}
// A broken, alternating edge follows the actual terrain. The branch
// itself is a dark violet incision with a cyan-lit lip, not a second
// wide blue slash. Deterministic angular bends remain fixed in world
// space while the existing front advances and the tail withdraws.
function fissureSampler(e:WindEvent,k:number){
  const d=2.15+k*2.52,side=k%2?-1:1;
  const {point:P}=lineSpace(e);
  const spread=4.8+1.65*seed01(e.id*43+k*17),travel=1.65+1.55*seed01(k*23+4);
  const bends=Array.from({length:11},(_,j)=>(seed01(e.id*19+k*31+j*11)-.5)*1.18*Math.sin(Math.PI*j/10));
  return (u:number)=>{
    const q=clamp(u),knot=q*10,i=Math.min(9,Math.floor(knot)),f=knot-i;
    const bend=bends[i]*(1-f)+bends[i+1]*f;
    const along=d+travel*q+bend,across=side*(.44+spread*q);
    const sine=Math.sin(Math.PI*q);
    const width=(.15+.40*sine**.65)*(1-.70*smooth((q-.73)/.27));
    const high=.105+.09*sine;
    return {center:P(along,across,high),
      inner:P(along-side*.21*width,across-side*width,high+.075),
      outer:P(along+side*.24*width,across+side*width,high+.05),width};
  };
}
export function riftFissureSection(e:WindEvent,k:number,u:number){
  return fissureSampler(e,k)(u);
}
export function drawFissures(m:Mesh,e:WindEvent,age:number){
  if(age<.15||age>=1.24)return;
  const {front}=riftBeat(age);
  for(let k=0;k<8;k++){
    const d=2.15+k*2.52,b=riftFissureBeat(age,d,k);
    if(d>front||b.power<.004||b.head<=b.tail)continue;
    const mask=(q:number)=>b.power*(1-q*.42)*smooth((b.head-q+.05)/.12)*smooth((q-b.tail+.06)/.16);
    const section=fissureSampler(e,k);
    let a=section(0);
    for(let i=1;i<=10;i++){
      const u=(i-1)/10,v=i/10,fa=mask(u),fb=mask(v),c=section(v);
      if(fa+fb>.003){
        // Baked dark inner groove, cooler shadow on the opposing bank,
        // and a fine silver-blue edge on the lit bank. Neither changes
        // geometry of the ground, collision, or the real damaging line.
        band(m,a.inner,c.inner,c.center,a.center,0x569bff,0x101947,fa*.43,fb*.43,fb*.80,fa*.80);
        band(m,a.center,c.center,c.outer,a.outer,0x111741,0x213ca4,fa*.80,fb*.80,0,0);
        ray(m,a.inner,c.inner,.015+a.width*.085,.015+c.width*.085,fa*.84,fb*.84,0x326de8,0xe6fcff,3.8);
      }
      a=c;
    }
  }
}

// Fracture fronts do not slide along with the shock wave. Each shard starts
// at its own position on the line after the front has reached that position.
export function drawRift(m:Mesh,solid:Mesh,e:WindEvent,age:number,cinematicSide=1){
  if(age<0||age>=RIFT_LIFE)return;
  const {point:P,R}=lineSpace(e);
  const {front,light,open,strike}=riftBeat(age);
  if(front<=.002)return;
  const reach=front;
  const n=48;
  const profile=[
    [-1.25,0x2d3cb5,0],[-.83,0x271b80,.72],[-.58,0x223fcb,.86],
    [-.18,0x07dfff,.96],[0,0xf2ffff,1],[.18,0x06fafa,.99],
    [.55,0x0d68e0,.87],[.77,0x28167c,.74],[1.24,0x2240c8,0]
  ];
  const section=(d:number)=>{
    const rag=.85+.13*Math.sin(d*3.24)+.18*seed01(Math.floor(d*2.15));
    const w=(.27+open*1.72)*rag*smooth(d/1.45);
    const f=light*(.5+.5*smooth((reach-d)/1.8));
    return {f,points:profile.map(([x])=>P(d,x*w,.13+Math.abs(x)*.1*open))};
  };
  let prev=section(0);
  for(let i=1;i<=n;i++){
    const d=reach*i/n,next=section(d);
    for(let k=0;k<profile.length-1;k++){
      const [,color,alpha]=profile[k],[,color2,beta]=profile[k+1];
      band(m,prev.points[k],next.points[k],next.points[k+1],prev.points[k+1],color,color2,
        prev.f*alpha,next.f*alpha,next.f*beta,prev.f*beta);
    }
    prev=next;
  }

  // Tilted shards of luminous *space* stand along the wound. Vertical
  // shafts punch through them in travelling groups with gaps in between.
  for(let i=0;i<15;i++){
    const seed=173*i+41*e.id;
    const d=1.35+i*1.61,side=i%2?1:-1;
    const elapsed=age-.016-.155*(d/RIFT_LENGTH)-.035*seed01(seed+1);
    if(elapsed<0||d>reach)continue;
    const turn=smooth(elapsed/.28);
    const fade=smooth(elapsed/.062)*(1-smooth((elapsed-.44)/.67));
    const width=1.35+seed01(seed+4)*1.75;
    const r=side*(.56+.92*turn);
    const low=P(d-.80,side*.17,.32),high=P(d+.73,r,.8+(2.0+seed01(seed+20)*2.8)*turn);
    const c=P(d+.4,r+side*width*.66,1.5+turn*.42),b=P(d+1.8,side*.18,.58);
    if(fade>.02){
      m.vertex(low,0x1758de,fade*.33);m.vertex(high,0x4ab4ff,fade*.07);m.vertex(c,0x3226ae,fade*.28);
      m.vertex(b,0x0fe7ff,fade*.38);m.vertex(high,0x709aff,fade*.05);m.vertex(c,0x4654fe,fade*.21);
      ray(m,low,c,.050,.009,fade*.9,fade*.4,0x278cff);
      ray(m,c,high,.037,.005,fade*.82,fade*.05,0x534ffc);
    }
    const bodyShaft=fade*(.55+.45*Math.sin(elapsed*8+i*1.2)**2);
    const tail=riftShaftTail(elapsed),shaft=Math.max(bodyShaft,tail.power);
    if(shaft<.01)continue;
    const h=(8+seed01(seed+9)*12)*smooth(elapsed/.10);
    const x=side*(.15+.76*seed01(seed+7));
    const foot=P(d,x,.18),peak=P(d,x,h);
    const w=(i%3===0?.125:.041)*(.95+strike*.44)*(1-.42*tail.retract);
    ray(m,P(d,x,.18+h*.63*tail.retract),peak,w,w*.22,shaft,0,0x19baff,0xe1ffff,5.25);
    if(i%3===0&&bodyShaft>.01) {
      // A wide, soft curtain with a clear luminous edge, never an opaque wall.
      const far=P(d+1.2,x+side*.52,.2),top=P(d+1.2,x+side*.52,h*.96);
      band(m,foot,peak,top,far,0x00eeff,0x325afc,bodyShaft*.40,0,0,0);
      ray(m,far,top,.033,.011,bodyShaft*.86,0,0x556fff,0xfbeaff,5);
    }
  }

  drawBanks(m,P,age,reach,light);
  drawRiftAirWake(m,e,age);
  drawFissures(m,e,age);
  // A single dominant, beveled aperture unfolds at the heart of the cut.
  // Three smaller gates follow it down the wound, not four identical rings.
  // The main pane tilts with its own perspective in the actual world.
  for(let k=0;k<4;k++){
    const d=3.2+k*4.25,elapsed=age-.02-.033*k;
    if(d>reach||elapsed<=0)continue;
    const power=smooth(elapsed/.068)*(1-smooth((elapsed-.32)/.57));
    if(power<=.01)continue;
    const main=k===1;
    const reveal=smooth(elapsed/.22);
    const radius=(main?3.29:1.55+.21*k)*(.72+.69*reveal);
    const turn=(main?0:Math.PI*.25)+(.035+.08*k)*Math.sin(elapsed*5);
    const at=(i:number,scale=1)=>{
      const a=i*TAU/4+turn,side=Math.cos(a)*radius*scale;
      return P(d+(main?cinematicSide*.80:.38)*side,side*(main?.60:1),radius*.98+Math.sin(a)*radius*scale);
    };
    for(let i=0;i<4;i++){
      const a=at(i),b=at(i+1);
      const f=power*(i===0||i===3?.95:.64);
      if(main){
        const ca=riftApertureProfile(elapsed,i),cb=riftApertureProfile(elapsed,i+1);
        // The two original translucent faces form a visible perspective
        // bevel, with an independent, narrow inner silver-cyan aperture.
        const bevel=(j:number,scale:number,shift:number)=>{
          const q=at(j,scale);
          return [q[0]+Math.sin(e.angle)*shift,q[1],q[2]+Math.cos(e.angle)*shift] as Point;
        };
        band(m,bevel(i,ca.inner,-ca.depth),bevel(i+1,cb.inner,-cb.depth),b,a,
          0x214bd0,0xbdfbff,0,0,f*.79,f*.79);
        band(m,a,b,bevel(i+1,cb.outer,cb.depth*.68),bevel(i,ca.outer,ca.depth*.68),
          0x88f6ff,0x1e38c8,f*.55,f*.55,0,0);
        if(f*.44>=.003)ray(m,bevel(i,ca.inset,-ca.depth*.52),bevel(i+1,cb.inset,-cb.depth*.52),
          .014,.014,f*ca.light,f*cb.light,0x86d6ff,0xf5ffff,3);
      }
      ray(m,a,b,main?.075:.032,main?.053:.02,f,f*.88,k%2?0x48faff:0x67a8ff);
    }
  }

  // A short optical cross-break travels through the same tilted plane
  // as the main aperture. It expands off the luminous centre and narrows
  // into four soft fins; the existing aperture and shards then take over.
  const aperture=riftApertureBeat(age);
  if(aperture.power>.004){
    const C=P(aperture.d,0,aperture.height);
    const Q=(a:number,r:number)=>P(aperture.d+cinematicSide*.80*r*Math.cos(a),
      .60*r*Math.cos(a),aperture.height+r*Math.sin(a));
    for(let i=0;i<4;i++){
      const a=Math.PI*.25+i*Math.PI*.5+.07*Math.sin(age*12);
      const n=aperture.radius*(i%2?.83:1);
      const front=Q(a,n),mid=Q(a,n*.33);
      const l=Q(a-.24,n*.48),r=Q(a+.24,n*.48);
      m.vertex(C,0xf5ffff,aperture.power*.78);
      m.vertex(l,0x307bfa,aperture.power*.22);m.vertex(front,0x3c7ef7,0);
      m.vertex(C,0xe7ffff,aperture.power*.78);
      m.vertex(front,0x386ffb,0);m.vertex(r,0x70deff,aperture.power*.20);
      ray(m,C,mid,.13,.071,aperture.power,aperture.power*.81,0x42caff,0xfaffff,4.2);
      ray(m,mid,front,.071,.003,aperture.power*.81,0,0x4ab8ff,0xdfffff,4.2);
    }
    flare(m,C,R,.64+aperture.radius*.14,aperture.power*.85,0x8befff,0xffffff,1.65);
  }

  // Substantial, rotating, closed polyhedra in two populations: the
  // ascending inner fragments and a heavier outer bank of broken earth.
  for(let i=0;i<54;i++){
    const seed=e.id*137+i*73;
    const d=1.20+seed01(seed)*(i<24?7.2:22.7);
    const local=age-(.018+.145*d/RIFT_LENGTH+.075*seed01(seed+2));
    if(local<0||d>front)continue;
    const life=.79+.51*seed01(seed+8),u=clamp(local/life);
    if(u>=1)continue;
    const s=i%2?1:-1,large=i%3===0;
    const push=1-(1-u)*(1-u),span=.28+seed01(seed+7)*.75;
    const side=s*(span+push*(large?1.4+seed01(seed+1)*1.9:1.2+seed01(seed+1)*4.5));
    const y=4*u*(1-u)*((large?1.38:.64)+seed01(seed+9)*(large?2.45:4.7));
    const scale=smooth(local/.078)*(1-smooth((u-.75)/.25));
    const radius=(large?.23+.40*seed01(seed+4):.076+.21*seed01(seed+4))*scale;
    const p=P(d+push*(.4+seed01(seed+6)*1.7),side,y+radius*.52);
    splinter(solid,m,p,seed,u,radius,radius*(1.9+seed01(seed+3)*1.8),
      Math.PI*.5-e.angle+(s<0?Math.PI:0),.14+seed01(seed+5)*.81,light);
  }
  // Travelling focal point and a long, brilliant seam, readable between
  // the shards even when most of the world has been pushed into shadow.
  if(light>.01){
    const center=P(12.4,0,2.1);
    flare(m,center,R,1.90+strike*1.8,light,0x5fefff,0xfffff4,3.8);
    flare(m,P(Math.min(4.6,front),0,.64),R,.62+strike*.98,light,0x6dcfff,0xfffcf6,2.40);
    for(let i=0;i<32;i++){
      const a=front*i/32,b=front*(i+1)/32;
      ray(m,P(a,0,.39),P(b,0,.39),.085,.085,light,light,0x27edff,0xffffff,5.7);
    }
  }
}
