import {Mesh,type Point,TAU,clamp} from './mesh';
import {band,ray,flare} from './light';
import type {CoopCastVisual} from './coop';
import {FIELD_HALF_LENGTH,FIELD_HALF_WIDTH} from './coopRoom';

// Coop-only world-space overlays. Fixed host center for Seal; current
// host-tracked center for Yuki's disk. No geometry allocated on solo draw.
function annulus(m:Mesh,x:number,y:number,z:number,r:number,width:number,alpha:number,edge:number,core:number,phase=0,count=36){
  if(alpha<.005)return;
  const p=(a:number,s:number):Point=>[x+Math.cos(a)*s,y,z+Math.sin(a)*s];
  for(let i=0;i<count;i++){
    const a=phase+i*TAU/count,b=phase+(i+1)*TAU/count;
    band(m,p(a,r-width),p(b,r-width),p(b,r),p(a,r),edge,core,0,0,alpha,alpha);
    band(m,p(a,r),p(b,r),p(b,r+width),p(a,r+width),core,edge,alpha,alpha,0,0);
  }
}
function diamond(m:Mesh,x:number,y:number,z:number,r:number,angle:number,alpha:number,edge:number,core:number){
  const p=(i:number):Point=>[x+Math.cos(angle+i*Math.PI/2)*r,y,z+Math.sin(angle+i*Math.PI/2)*r];
  for(let i=0;i<4;i++)ray(m,p(i),p(i+1),.012,.012,alpha,alpha,edge,core,3);
}

export function coopCastGeometry(m:Mesh,casts:readonly CoopCastVisual[]){
  m.clear();
  for(const c of casts){
    const u=clamp(c.progress),{x,y,z}=c.center,target:Point=[x,y+.75,z];
    const charging=c.phase==='charge',fade=charging?1:Math.pow(1-u,1.3);
    if(fade<.005)continue;
    if(c.kind==='seal'){
      // Existing Seal blade/impact use WindGeometry; this thin outline
      // exposes the exact host-owned target area on both screens.
      annulus(m,x,y+.10,z,3.55,.055,(charging?.30+.45*u:.68)*fade,0x3289f5,0xc1f7ff,0,42);
      diamond(m,x,y+.14,z,2.52,c.angle+.7*u,(charging?.45:.60)*fade,0x3569dd,0xe3fbff);
      continue;
    }
    if(c.kind==='charged'){
      // Existing charged gather/release FX carry the cut. This narrow
      // host-aligned guide shows its committed direction and hit corridor.
      const {x:ox,y:oy,z:oz}=c.impactOrigin??c.origin,s=Math.sin(c.angle),d=Math.cos(c.angle);
      const p=(forward:number,side:number):Point=>[ox+s*forward+d*side,oy+.10,oz+d*forward-s*side];
      const f=fade*(charging?.25+.30*u:.62);
      for(const side of [-2,2])ray(m,p(-.6,side),p(6.2,side),.019,.009,f,f*.65,0x366ae1,0xc0fbff,2);
      ray(m,p(6.2,-2),p(6.2,2),.012,.012,f*.7,f*.7,0x366ae1,0xc0fbff,2);
      continue;
    }
    if(c.kind==='feather'){
      // Six distinct folded, feather-shaped ribbons orbit the tracked
      // target then descend through it; no extra damage or repeated hits.
      const edge=0xe0b14f,core=0xfffbe0,rot=c.angle+u*1.35;
      const spread=charging?1.8-.50*u:.48+1.12*u;
      const alpha=fade*(charging?.48+.45*u:(c.hit?.90:.46));
      for(let i=0;i<6;i++){
        const a=rot+i*TAU/6,dx=Math.cos(a),dz=Math.sin(a),tx=-dz,tz=dx;
        const cy=y+(charging?1.1+u*1.45:2.55-u*2.15)+(i%2?.28:0);
        const center:Point=[x+dx*spread,cy,z+dz*spread];
        const P=(q:number,w:number,fold=0):Point=>[center[0]+tx*w+dx*(q*.35+fold),center[1]+q,center[2]+tz*w+dz*(q*.35+fold)];
        const h=.68+.16*(i%2),tip=P(-h*.6,0),top=P(h,0),ridge=P(.1,0,.13),left=P(.15,-.20),right=P(.15,.20);
        for(const wing of [left,right]){
          m.vertex(tip,edge,0);m.vertex(wing,edge,alpha*.55);m.vertex(ridge,core,alpha);
          m.vertex(top,edge,0);m.vertex(ridge,core,alpha);m.vertex(wing,edge,alpha*.55);
        }
        ray(m,tip,top,.009,.006,alpha*.30,alpha*.72,edge,core,3);
        if(!charging)ray(m,top,target,.016,.011,alpha*.30,alpha*.72,edge,core,3);
      }
      if(!charging)flare(m,target,[Math.cos(rot),0,Math.sin(rot)],.38+.48*(1-u),alpha,edge,core,1.35);
      continue;
    }
    if(c.kind==='domain'||c.kind==='oath'){
      // Local territory (not a global/red sky): boundary opens from a
      // crimson ring into folded light petals, then disappears on release.
      if(c.kind==='domain'){
        const reach=clamp(u*8),r=8*(.30+.7*reach),edge=0xb94366,core=0xffa4ae;
        annulus(m,x,y+.14,z,r,.13,.78,edge,core,c.angle,44);
        annulus(m,x,y+.20,z,r*.95,.055,.52,edge,0xffddda,-u*.55,36);
        for(let i=0;i<10;i++){
          const a=i*TAU/10+c.angle,dx=Math.cos(a),dz=Math.sin(a),s=Math.max(.10,1-reach),w=.35+s*.35;
          const P=(d:number,h:number,l:number):Point=>[x+dx*d-dz*l,y+h,z+dz*d+dx*l];
          const root=P(r*.74,.14,0),tip=P(r,1.3+s*2.7,0),left=P(r*.84,.64+s*.75,-w),right=P(r*.84,.64+s*.75,w),ridge=P(r*.93,1+s,0);
          for(const [a,b,d] of [[root,left,ridge],[left,tip,ridge],[tip,right,ridge],[right,root,ridge]]){
            m.vertex(a,edge,.1+s*.30);m.vertex(b,edge,.32+s*.30);m.vertex(d,core,.76-s*.1);
          }
          ray(m,root,tip,.024,.010,.52,.65,edge,core,2.4);
        }
      }else{
        // Pale eclipse crown above the host target and descending light.
        const edge=0xd6ac91,core=0xfffbe2,power=fade*(c.hit?1:.75),r=(7+(c.pick??0)*1.9)*(.28+.72*u),h=5.1-u*2.5;
        annulus(m,x,y+.12,z,r,.09,power*.85,edge,core,0,44);
        annulus(m,x,y+h,z,1.5+.7*u,.13,power,edge,core,c.angle+u*.3,40);
        annulus(m,x,y+h+.13,z,1.2+.65*u,.035,power*.85,edge,core,-u*.6,28);
        for(let i=0;i<10;i++){
          const a=c.angle+i*TAU/10,cs=Math.cos(a),sn=Math.sin(a),R=r*(.27+.18*(i%2));
          const from:Point=[x+cs*(1.55+.45*u),y+h,z+sn*(1.55+.45*u)],to:Point=[x+cs*R,y+.15,z+sn*R];
          ray(m,from,to,.055,.015,power*.8,power*.95,edge,core,4);
          flare(m,to,[cs,0,sn],.36,power*.74,edge,core,1.5);
        }
        ray(m,[x,y+.12,z],[x,y+h,z],.15,.04,power*.9,power*.7,edge,core,4);
      }
      continue;
    }
    if(c.kind==='prayer'||c.kind==='ripple'||c.kind==='purity'||c.kind==='chaos'){
      // Fixed remote anchor; a luminous prayer bloom and expanding release.
      const chaos=c.kind==='chaos',edge=chaos?0xbb304f:0xc2a36a,core=chaos?0xff8872:0xfff7df;
      const r=c.kind==='purity'?5:c.kind==='chaos'?7:c.kind==='ripple'?3.6:2.1;
      const power=fade*(charging?.62:.94),rot=u*1.7+c.angle;
      const reach=charging?.5+.5*Math.min(1,u*7):.20+.80*u;
      annulus(m,x,y+.14,z,r*reach,.075,power,edge,core,rot,40);
      annulus(m,x,y+.35,z,r*reach*.67,.035,power*.76,edge,core,-rot,32);
      for(let j=0;j<8;j++){
        const a=rot+j*TAU/8,sn=Math.sin(a),cs=Math.cos(a),q=r*reach*(charging?.7:.55);
        const base:Point=[x+cs*q,y+.12,z+sn*q],top:Point=[x+cs*q*.55,y+(charging?1.8:3.2)*(1-.5*u),z+sn*q*.55];
        ray(m,base,top,.033,.011,power*.75,power*.33,edge,core,3.2);
        if(!charging)flare(m,base,[cs,0,sn],.25,power*.75,edge,core,1.8);
      }
      if(!charging&&c.kind!=='ripple')ray(m,[x,y+.12,z],[x,y+4.7*(1-.5*u),z],.15,.025,power,power*.7,edge,core,4);
      continue;
    }
    if(c.kind==='field'){
      // Committed rectangular field from the Yuki prototype (8.05 x 5.2m).
      // A low translucent floor, vertical lantern columns, diagonal light flows.
      const edge=0x5ca7ed,core=0xeafaff,gold=0xffe6aa;
      const sn=Math.sin(c.angle),cs=Math.cos(c.angle),power=fade*(charging?.25+.52*u:(c.hit?.90:.45));
      const reach=charging?.55+.45*u:1,W=FIELD_HALF_WIDTH*reach,L=FIELD_HALF_LENGTH*reach;
      const P=(f:number,s:number,h:number):Point=>[x+sn*f+cs*s,y+h,z+cs*f-sn*s];
      for(const side of [-1,1]){
        ray(m,P(-L,side*W,.13),P(L,side*W,.13),.04,.04,power,power,edge,core,3);
        ray(m,P(side*L,-W,.13),P(side*L,W,.13),.04,.04,power,power,edge,core,3);
      }
      band(m,P(-L,-W,.07),P(-L,W,.07),P(L,W,.07),P(L,-W,.07),edge,core,power*.12,power*.12,power*.07,power*.07);
      const H=charging?.6+1.5*u:2.5-.85*u;
      for(const side of [-1,1])for(let i=0;i<5;i++){
        const f=L*(i/2-1),s=side*W,h=H*(.8+.2*Math.sin(i+u*5));
        ray(m,P(f,s,.09),P(f,s,h),.034,.009,power*.9,power*.25,edge,core,3);
        flare(m,P(f,s,.16),[cs,0,-sn],.13,power*.75,edge,gold,1.4);
      }
      for(let i=0;i<6;i++){
        const q=((i/6+u*.36)%1)*2-1;
        ray(m,P(q*L,-W,.28),P(Math.min(1,q+.55)*L,W,H*.85),.025,.008,power*.48,power*.70,edge,core,3);
      }
      if(!charging)ray(m,P(0,0,.15),P(0,0,H+1),.115,.019,power,power*.55,gold,core,4);
      continue;
    }
    const edge=0xf2a936,core=0xfff9cd,rot=c.angle+u*TAU*1.35;
    if(charging){
      const r=.55+1.25*u;
      annulus(m,x,y+.20,z,r,.067,.75,edge,core,rot,32);
      annulus(m,x,y+.40,z,r*.72,.045,.58,edge,core,-rot,24);
      for(let i=0;i<6;i++){
        const a=rot+i*TAU/6,p:Point=[x+Math.cos(a)*r,y+.25,z+Math.sin(a)*r];
        flare(m,p,[Math.cos(a),0,Math.sin(a)],.18+.15*u,.55,edge,core,1.25);
      }
      const dx=x-c.origin.x,dz=z-c.origin.z,d=Math.hypot(dx,dz)||1,nx=-dz/d,nz=dx/d;
      for(const side of [-1,1]){
        const source:Point=[c.origin.x+nx*.32*side,c.origin.y+1,c.origin.z+nz*.32*side];
        ray(m,source,[x+nx*.28*side,y+.65,z+nz*.28*side],.024,.018,.35+.35*u,.65,edge,core,3.5);
      }
    }else{
      const power=fade*(c.hit?.97:.50),r=.75+2.25*u;
      annulus(m,x,y+.12,z,r,.11*(1-u)+.04,power,edge,core,rot,36);
      annulus(m,x,y+.65+.35*u,z,r*.70,.065,power*.85,edge,core,-rot,30);
      ray(m,[x,y+.1,z],[x,y+3.4*(1-u*.58),z],.15*(1-u)+.035,.035,power,power*.65,edge,core,4);
      flare(m,target,[Math.cos(rot),0,Math.sin(rot)],.65*(1-u)+.12,power,edge,core,1.45);
      for(let i=0;i<8;i++){
        const a=rot+i*TAU/8,tip:Point=[x+Math.cos(a)*r,y+.3+u*.88,z+Math.sin(a)*r];
        ray(m,target,tip,.028,.002,power*.8,power*.28,edge,core,3.2);
      }
    }
  }
  return m.finish();
}
