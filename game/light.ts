import { clamp, Mesh, mix, type Point, TAU } from './mesh';

// Small building blocks shared by the directed rupture and the sword skills.
// All points (including the flares) live in the scene's coordinate system.
export const seed01=(n:number)=>{
  const raw=Math.sin(127.1*n+41.7)*43758.5453;
  return raw-Math.floor(raw);
};

export function band(m:Mesh,a:Point,b:Point,c:Point,d:Point,lo:number,hi:number,
  left:number,right:number,topRight:number,topLeft:number){
  m.vertex(a,lo,left);m.vertex(b,lo,right);m.vertex(c,hi,topRight);
  m.vertex(c,hi,topRight);m.vertex(d,hi,topLeft);m.vertex(a,lo,left);
}

export function offset(p:Point,axis:Point,w:number):Point{
  return [p[0]+axis[0]*w,p[1]+axis[1]*w,p[2]+axis[2]*w];
}

// Emit two perpendicular tapered strips. The thin centre is a separate
// luminous ridge, so a beam still has a core seen edge-on or foreshortened.
export function ray(m:Mesh,a:Point,b:Point,wa:number,wb:number,fa:number,fb:number,
  edge=0x1870ff,core=0xf0ffff,halo=3.5){
  if(Math.max(fa,fb)<.003)return;
  const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2];
  const h=Math.hypot(x,z),len=Math.hypot(h,y);
  if(len<.0001)return;
  const u:Point=h>.0001?[-z/h,0,x/h]:[1,0,0];
  const v:Point=[y*u[2]/len,(z*u[0]-x*u[2])/len,-y*u[0]/len];
  for(const axis of [u,v]){
    for(const side of [-1,1]){
      const A=offset(a,axis,side*wa),B=offset(b,axis,side*wb);
      band(m,A,B,offset(b,axis,side*wb*halo),offset(a,axis,side*wa*halo),
        edge,edge,fa*.48,fb*.48,0,0);
      band(m,a,b,B,A,core,edge,fa,fb,fb*.73,fa*.73);
    }
  }
}

export function flare(m:Mesh,p:Point,axis:Point,r:number,alpha:number,
  edge=0x67edff,core=0xfffce4,stretch=1){
  if(alpha<.005||r<.001)return;
  const up:Point=[0,1,0];
  for(const s of [-1,1]){
    const horizontal=offset(p,axis,r*s*stretch);
    const vertical=offset(p,up,r*s*.84);
    ray(m,p,horizontal,r*.025,.001,alpha,0,edge,core,5);
    ray(m,p,vertical,r*.020,0,alpha,0,edge,core,5);
    for(const j of [-1,1]){
      const a=offset(p,axis,r*s*.58),b=offset(p,up,r*j*.55);
      const c=offset(offset(p,axis,r*s*.10),up,r*j*.10);
      m.vertex(p,core,alpha);m.vertex(a,core,alpha*.30);m.vertex(c,core,alpha*.9);
      m.vertex(p,core,alpha);m.vertex(b,core,alpha*.20);m.vertex(c,core,alpha*.9);
    }
  }
}

// A broken prism with a skewed pentagonal waist, two different tips and
// independent tumble about two axes. Closed faces write to the depth buffer.
// A cyan vein stays on its actual facet and disappears behind the stone.
export type SplinterShape={rot:number;tilt:number;angle:number;waist:number[];notch:number[];dark:number};
export function splinterShape(seed:number):SplinterShape{
  return {rot:seed01(seed+1),tilt:seed01(seed+2),angle:seed01(seed+7),
    waist:Array.from({length:5},(_,i)=>seed01(seed+10+i)),
    notch:Array.from({length:5},(_,i)=>seed01(seed+21+i)),dark:seed01(seed+42)};
}
export function splinter(solid:Mesh,glow:Mesh,p:Point,seed:number,phase:number,
  radius:number,length:number,azimuth:number,lean:number,light:number,blue=0x36dfff,palette?:readonly [number,number,number],shape?:SplinterShape){
  if(radius<.008||length<.012)return;
  const rot=azimuth+phase*((shape?.rot??seed01(seed+1))*1.6-.8);
  const tilt=lean+phase*(1.9+(shape?.tilt??seed01(seed+2))*3.2);
  const ct=Math.cos(tilt),st=Math.sin(tilt),ca=Math.cos(rot),sa=Math.sin(rot);
  const axis:Point=[ca*st,ct,sa*st],u:Point=[ca*ct,-st,sa*ct],v:Point=[-sa,0,ca];
  const coord=(x:number,h:number,z:number):Point=>[
    p[0]+axis[0]*h+u[0]*x+v[0]*z,
    p[1]+axis[1]*h+u[1]*x,
    p[2]+axis[2]*h+u[2]*x+v[2]*z
  ];
  const head=coord(-radius*.29,length*.60,radius*.14);
  const base=coord(radius*.21,-length*.40,-radius*.34);
  const angle=(shape?.angle??seed01(seed+7))*TAU+phase*2.7;
  const ring=(i:number)=>{
    const a=angle+i*TAU/5,w=radius*(.64+.50*(shape?.waist[i]??seed01(seed+10+i)));
    return coord(Math.cos(a)*w,length*((shape?.notch[i]??seed01(seed+21+i))*.22-.14),Math.sin(a)*w*.77);
  };
  const first=ring(0);
  let prev=first;
  const dark=mix(palette?.[0]??0x070b2a,palette?.[1]??0x251c4d,shape?.dark??seed01(seed+42));
  for(let i=0;i<5;i++){
    const next=i===4?first:ring(i+1);
    // Light comes from the broken edge, with a much darker back face.
    const facing=clamp(.42+.47*Math.sin(angle+(i+.5)*TAU/5+rot)+.11*ct);
    const tint=mix(dark,palette?.[2]??0x6593f0,facing*.90);
    const rim=mix(tint,blue,clamp(facing*light*(i===2?.94:.43)));
    solid.tri(head,prev,next,tint,rim,i===2?rim:tint);
    solid.tri(base,next,prev,dark,mix(dark,tint,.65),rim);
    if(i===2&&light>.07){
      ray(glow,head,prev,radius*.014,radius*.048,light*.4,light,blue,0xcaffff,3);
      ray(glow,prev,next,radius*.048,radius*.008,light,light*.15,blue,0xabffff,3);
    }
    prev=next;
  }
}
