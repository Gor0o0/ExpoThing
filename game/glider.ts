import { clamp, Mesh, type Point } from './mesh';

// Stamina belongs to the party, not the current model. Rates are deliberately
// small provisional tuning values so exploration can be tested independently.
export const STAMINA_MAX=100, GLIDE_DRAIN=14, STAMINA_REGEN=24, STAMINA_RECOVERY_DELAY=.6;
export const GLIDE_SPEED=7.4, GLIDE_FALL_SPEED=2.05;

// A wind-sail with scalloped fabric panels. Its two harness lines end at
// the sampled physical hands, so banking never leaves it floating detached.
export function gliderMesh(m:Mesh,left:Point,right:Point,face:number,open:number,time:number){
  m.clear(); if(open<=.001)return;
  const f=clamp(open),R:Point=[Math.cos(face),0,-Math.sin(face)],F:Point=[Math.sin(face),0,Math.cos(face)];
  const center:Point=[(left[0]+right[0])/2,Math.max(left[1],right[1])+1.30,(left[2]+right[2])/2];
  const drift=.025*Math.sin(time*5.2)*f;
  const point=(u:number,v:number):Point=>{
    const a=Math.abs(u),span=(.21+1.63*f)*u;
    const h=.31*f*(1-a*a)-.21*f*a*a+f*(.28-.62*v+.16*Math.sin(v*Math.PI))+drift*Math.sin(u*2.7);
    const chord=.23+f*(1.15-.38*a*a),z=.32*f-.59*f*a*a-v*chord+.065*f*v**3*Math.cos(u*4*Math.PI);
    return [center[0]+R[0]*span+F[0]*z,center[1]+h,center[2]+R[2]*span+F[2]*z];
  };
  // Alternating warm ivory and turquoise cloth; curved ribs and a darker
  // trailing hem give the sail volume rather than a flat board.
  for(let i=0;i<16;i++){
    const u=-1+i/8,v=u+.125;
    const color=i===0||i===15?0x227e8d:i<3||i>12?0x54b8aa:i===7||i===8?0xffdda0:0xfff0cc;
    for(let j=0;j<4;j++){
      const a=j/4,b=(j+1)/4,c=j===3?0x228d97:color;
      m.quad(point(u,a),point(v,a),point(v,b),point(u,b),c,j===3?0x17616f:c);
    }
    m.tube(point(u,0),point(v,0),.021,.021,0xd7b56a,5,0xa67b46);
    m.tube(point(u,1),point(v,1),.012,.012,0x195d70,5);
    if(i%4===0||i===8)for(let j=0;j<4;j++)m.tube(point(u,j/4),point(u,(j+1)/4),.010,.010,0xb99c62,4);
  }
  for(const [s,hand] of [[-1,left],[1,right]] as const){
    const grip:Point=[hand[0],hand[1],hand[2]];
    m.tube(grip,point(s*.66,.10),.018,.012,0x725542,5);
    m.tube(grip,point(s*.72,.87),.015,.009,0x9c7653,5);
    m.ball(grip[0],grip[1],grip[2],.062,.062,.062,0xdcc18a,0x977546,8,6);
  }
}
