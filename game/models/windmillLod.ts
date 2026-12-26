import { Mesh, TAU, type Point } from '../mesh';
import type { RenderQuality } from '../render-quality';

// Both procedural/native and authored variants share the same pivot,
// radius, sail outline and muted material palette. No extra pass or blend.
export function nativeWindmillRotor(){
  const m=new Mesh();
  for(let i=0;i<4;i++){
    const c=Math.cos(i*TAU/4),s=Math.sin(i*TAU/4);
    const p=(u:number,v:number,z=0):Point=>[c*u-s*v,s*u+c*v,z];
    // Tapered spar, no coplanar red stripes or flickering old braces.
    m.tube(p(.18,-.045),p(4.49,-.045),.121,.054,0x95653b,4,0x644127);
    const sections=[[.92,.44,.060],[2.03,.61,.112],[3.25,.78,.100],[4.30,1,.035]];
    for(let k=0;k<3;k++){
      const [u,w,b]=sections[k],[v,h,d]=sections[k+1];
      m.quad(p(u,.065,.022),p(v,.065,.022),p(v,.065+h*.46,.046+d),p(u,.065+w*.46,.046+b),0xefdaa7,0xf5dfaa);
      m.quad(p(u,.065+w*.46,.046+b),p(v,.065+h*.46,.046+d),p(v,.065+h,.022),p(u,.065+w,.022),0xf9e8bb,0xffedbf);
    }
    // Straight binding follows the silhouette exactly (small slope).
    m.tube(p(.92,.505,.022),p(4.30,1.065,.022),.035,.035,0x408282,4,0x376b6e);
    m.quad(p(.92,.035,.034),p(.97,.035,.034),p(.97,.505,.034),p(.92,.505,.034),0xa06b40);
    m.quad(p(4.25,.035,.034),p(4.30,.035,.034),p(4.30,1.065,.034),p(4.25,1.065,.034),0xa06b40);
    // Single baked strips instead of timber detail or geometry on both sides.
    for(const [u,w,b] of sections.slice(1,3)){
      m.quad(p(u-.028,.065,.034),p(u+.028,.065,.034),p(u+.028,.065+w*.46,.058+b),p(u-.028,.065+w*.46,.058+b),0xc19a60);
      m.quad(p(u-.028,.065+w*.46,.058+b),p(u+.028,.065+w*.46,.058+b),p(u+.028,.065+w,.034),p(u-.028,.065+w,.034),0xc19a60);
    }
  }
  m.tube([0,0,-.39],[0,0,.33],.26,.36,0xc58a44,8,0x93603c);
  m.tube([0,0,.33],[0,0,.50],.17,.13,0x438681,8,0x335c5d);
  m.tube([0,0,.50],[0,0,.54],.085,.045,0xe9c575,6,0xc19754);
  return m;
}

// Distances use camera-to-pivot divided by instance scale, so equally
// sized onscreen rotors get equivalent detail levels. A dead band prevents
// oscillation from ordinary camera motion. Quality changes resolve afresh.
export function detailedWindmill(quality:RenderQuality,distance:number,previous?:boolean){
  const inner=quality==='high'?38:24, outer=quality==='high'?48:31;
  return distance<(previous===undefined?(inner+outer)*.5:previous?outer:inner);
}
