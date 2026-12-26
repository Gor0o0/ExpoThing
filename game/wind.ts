import { Mesh, Point, TAU, mix } from './mesh';
import { platforms, skyIslet } from './island';
import { floatingIsletMesh } from './scenery';

// Architecture uses the same dimensions as collision surfaces.
export function windPlatforms(){
  const m=new Mesh();
  for(const [i,p] of platforms.entries()){
    if(p===skyIslet)continue;
    const {x,y,z,r}=p;
    m.tube([x,y-1.6,z],[x,y-.19,z],r*.40,r,0x74909b,12,0x435877);
    m.tube([x,y-.23,z],[x,y,z],r,r*.98,0xf7dfad,20,0x9b7c72);
    m.tube([x,y-.045,z],[x,y+.012,z],r*.88,r*.88,0x95d3bc,20,0x69aaad);
    for(let k=0;k<8;k++){
      const a=k*TAU/8, b=a+.11;
      const pt=(a:number,s:number): Point=>[x+Math.cos(a)*r*s,y+.025,z+Math.sin(a)*r*s];
      m.quad(pt(a,.79),pt(a,.96),pt(b,.96),pt(b,.79),i===2?0xa9ffff:0xfff3c9);
    }
    // A small pennant facing the route.
    m.tube([x+r*.7,y,z],[x+r*.7,y+1.24,z],.047,.037,0x9f7755,6);
    m.tri([x+r*.7,y+1.23,z],[x+r*.7+.65,y+1.04,z+.1],[x+r*.7,y+.82,z],0x41bdbd,0xc0fff0,0x5589b4,.09);
  }
  const island=floatingIsletMesh().finish();
  for(let i=0;i<island.length;i+=7){
    const color=(Math.round(island[i+3]*255)<<16)|(Math.round(island[i+4]*255)<<8)|Math.round(island[i+5]*255);
    m.vertex([island[i],island[i+1],island[i+2]],color,island[i+6]);
  }
  return m;
}
export function spirit(){
  const body=new Mesh();
  body.ball(0,.70,0,.62,.65,.59,0x754faa,0x392753,18,10,true);
  body.ball(0,.93,.12,.43,.38,.48,0xb38be9,0x60308e,14,9,true);
  for(const s of [-1,1]){
    body.ball(s*.24,.89,.53,.105,.15,.043,0x291e48,0x291e48);
    body.ball(s*.24-.025,.93,.57,.047,.061,.014,0xd4fcff,0xd4fcff);
    body.tube([s*.31,1.05,0],[s*.54,1.53,-.05],.18,.018,0xa37ce6,7,0x634498);
  }
  body.tube([0,.27,0],[0,.06,-.21],.32,.035,0x7d59b9,9);
  return body;
}
// A smooth core and transparent margins, evaluated by the wind shader.
// Vertex weight is normally grass sway; for VFX it is the alpha envelope.
function fxQuad(m:Mesh,a:Point,b:Point,c:Point,d:Point,ca:number,cb:number,wa:number,wb:number,wc:number,wd:number){
  m.vertex(a,ca,wa);m.vertex(b,ca,wb);m.vertex(c,cb,wc);
  m.vertex(c,cb,wc);m.vertex(d,cb,wd);m.vertex(a,ca,wa);
}
export function slash(full=false, reverse=false){
  const m=new Mesh(), segments=64, span=full?TAU:Math.PI*1.35;
  const start=full?0:-span/2;
  const bands=[[-.12,0,0x156c9e],[.10,.22,0x299ed4],[.44,.55,0x40dbdd],[.72,.83,0x81f9e4],[.91,1,0xeaffeb],[1,.65,0xa7fbff],[1.14,0,0x6ab8da]];
  for(let i=0;i<segments;i++){
    const u=i/segments,v=(i+1)/segments;
    const wave=(t:number)=>full?.32+.22*Math.sin(t*TAU*3):.08+.43*Math.sin(Math.PI*t);
    const p=(t:number,s:number):Point=>{
      const a=start+t*span, r=1-wave(t)*(1-s);
      return [Math.sin(a)*r, (reverse?-1:1)*.18*Math.sin(a)+.11*Math.sin(t*TAU),Math.cos(a)*r];
    };
    const envelope=(t:number)=>full?1:Math.pow(Math.max(0,Math.sin(t*Math.PI)),.55);
    for(let k=0;k<bands.length-1;k++){
      const [x,wx,cx]=bands[k], [y,wy,cy]=bands[k+1];
      fxQuad(m,p(u,x),p(v,x),p(v,y),p(u,y),cx,cy,wx*envelope(u),wx*envelope(v),wy*envelope(v),wy*envelope(u));
    }
  }
  return m;
}
export function ribbon(){
  const m=new Mesh(), edges=[[-.25,0],[.23,.7],[.5,1],[.77,.7],[1.25,0]];
  for(let i=0;i<30;i++){
    const u=i/30,v=(i+1)/30;
    const p=(t:number,s:number):Point=>[(.12*Math.sin(t*TAU)+(s-.5)*.11*Math.sin(Math.PI*t)), .08*Math.sin(t*Math.PI),t];
    const env=(t:number)=>Math.pow(Math.max(0,Math.sin(t*Math.PI)),.55);
    for(let k=0;k<edges.length-1;k++){
      const [a,wa]=edges[k],[b,wb]=edges[k+1];
      fxQuad(m,p(u,a),p(v,a),p(v,b),p(u,b),mix(0x35b9e2,0xe5fff0,u),mix(0x6cebe2,0xf2fff9,v),wa*env(u),wa*env(v),wb*env(v),wb*env(u));
    }
  }
  return m;
}
export function airShock(){
  const m=new Mesh();
  const bands=[[.72,0],[.85,.32],[.94,1],[.99,.64],[1.10,0]];
  for(let i=0;i<64;i++){
    const a=TAU*i/64,b=TAU*(i+1)/64;
    const p=(a:number,r:number):Point=>[Math.cos(a)*r,.05+Math.sin(a*7)*.021,Math.sin(a)*r];
    for(let k=0;k<bands.length-1;k++){
      const [r,wa]=bands[k],[s,wb]=bands[k+1];
      fxQuad(m,p(a,r),p(b,r),p(b,s),p(a,s),0x66e4ee,0xeaffee,wa,wa,wb,wb);
    }
  }
  return m;
}
export function shard(){
  const m=new Mesh();
  const tip:Point=[0,.24,0],bottom:Point=[0,-.24,0];
  const rim:Point[]=[[.06,0,0],[0,0,.045],[-.06,0,0],[0,0,-.045]];
  for(let i=0;i<4;i++){const a=rim[i],b=rim[(i+1)%4];m.tri(a,b,tip,0x88fae8,0xcefaff,0xf9ffe9);m.tri(b,a,bottom,0x54a9ca,0x72e8ef,0xcefaff);}
  return m;
}
export function ring(){
  const m=new Mesh();
  for(let i=0;i<48;i++){
    const a=TAU*i/48,b=TAU*(i+1)/48;
    const p=(a:number,r:number):Point=>[Math.cos(a)*r,0,Math.sin(a)*r];
    m.quad(p(a,.93),p(b,.93),p(b,1),p(a,1),0xffb06c,0xffe6ae);
  }
  return m;
}

export function skyBlade(){
  const m=new Mesh();
  const a:Point=[0,-2.9,0],b:Point=[-.43,-1.7,0],c:Point=[-.37,2.1,0],d:Point=[0,2.5,0],e:Point=[.37,2.1,0],f:Point=[.43,-1.7,0],r:Point=[0,.25,.24],back:Point=[0,.25,-.24];
  const points=[a,b,c,d,e,f];
  for(let i=0;i<points.length;i++){
    const u=points[i],v=points[(i+1)%points.length];
    m.tri(u,v,r,0x82fbeb,0xd4fff5,0x208fb2);
    m.tri(v,u,back,0x3baccb,0x9dfff3,0x367aa7);
    m.tube(u,v,.025,.025,0xf1ffdf,5);
  }
  m.tube([0,2.4,0],[0,3.2,0],.085,.08,0xffd99b);
  m.tube([-.62,2.42,0],[.62,2.42,0],.09,.09,0xfff0b5);
  m.ball(0,3.25,0,.13,.14,.13,0xa0ffef);
  return m;
}

// Stylized fantasy sword for our small adventurer. The local origin is the
// center of the grip; +Y runs toward the tip. It is an actual faceted prop,
// not a camera-facing image or a detached visual effect.
export const SWORD_GUARD=.15, SWORD_TIP=1.69;
export function windSword(){
  const m=new Mesh(),edge=new Mesh();
  const rings=[
    {y:.15,w:.068,d:.025},{y:.27,w:.123,d:.048},
    {y:.42,w:.085,d:.033},{y:1.21,w:.081,d:.024},
    {y:1.49,w:.049,d:.015},{y:SWORD_TIP,w:0,d:0},
  ];
  const section=(r:{y:number;w:number;d:number}):Point[]=>[[-r.w,r.y,0],[0,r.y,r.d],[r.w,r.y,0],[0,r.y,-r.d]];
  for(let i=0;i<rings.length-1;i++){
    const a=section(rings[i]),b=section(rings[i+1]);
    for(let k=0;k<4;k++){
      const n=(k+1)%4,col=[0x88cff2,0x346ab4,0x4069a9,0xc0eaff][k];
      m.tri(a[k],a[n],b[n],col,k%2?0x729fc7:0xe4f6ff,col);m.tri(a[k],b[n],b[k],col,0xbbe8ff,col);
    }
    for(const k of [0,2])m.tube(a[k],b[k],.010,.007,0xf5fbff,5,0x85c3e9);
    // Inner bright channel stays narrow; the metallic silhouette remains readable.
    for(const s of [-1,1]){
      const A:Point=[-.017,rings[i].y,s*(rings[i].d+.002)],B:Point=[.017,rings[i].y,s*(rings[i].d+.002)];
      const C:Point=[.009,rings[i+1].y,s*(rings[i+1].d+.002)],D:Point=[-.009,rings[i+1].y,s*(rings[i+1].d+.002)];
      fxQuad(edge,A,B,C,D,0x98e7ff,0xd4f8ff,.78,.78,.92,.92);
    }
  }
  // Slim wrapped grip and jewel pommel, with a swept wing-shaped guard.
  m.tube([0,-.19,0],[0,.12,0],.042,.042,0x182c57,10,0x101c3a);
  for(let i=0;i<5;i++){const y=-.15+i*.053;m.tube([0,y,0],[0,y+.012,0],.047,.047,0xc5cce0,8,0x6a8bb2);}
  m.ball(0,-.20,0,.066,.059,.055,0x4c82d2,0x263e83,8,5);
  for(const s of [-1,1]){
    const a:Point=[s*.03,.10,0],b:Point=[s*.19,.12,0],c:Point=[s*.26,.26,0],d:Point=[s*.09,.22,0];
    m.tri(a,b,c,0xc9f0ff,0x5388c8,0xf5fcff);m.tri(a,c,d,0x729fce,0xe6f8ff,0x9bd5ed);
    m.tube(a,b,.027,.021,0xd9e4ed,7,0x5178af);m.tube(b,c,.021,.009,0xc7efff,7,0x7d9bbf);
  }
  m.ball(0,.15,.043,.071,.085,.029,0x61d5f7,0x24569a,7,5);
  return {body:m,light:edge};
}
