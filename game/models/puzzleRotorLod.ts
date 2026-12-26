import { Mesh, TAU, type Point } from '../mesh';
import type { RenderQuality } from '../render-quality';

// Lightweight game-native version shares the authored four-blade silhouette,
// palette and exact pivot. Less segmentation, no decorative rivets/bevels.
export function nativePuzzleRotor(){
  const m=new Mesh();
  const at=(a:number,r:number,d:number):Point=>[Math.cos(a)*r,Math.sin(a)*r,d];
  for(let i=0;i<16;i++){
    const a=i*TAU/16,b=(i+1)*TAU/16;
    m.quad(at(a,.68,.054),at(b,.68,.054),at(b,.78,.054),at(a,.78,.054),0xb39663,0xd7b781);
    m.quad(at(a,.78,-.054),at(b,.78,-.054),at(b,.68,-.054),at(a,.68,-.054),0x6a8984,0xa88253);
    m.quad(at(a,.78,.054),at(b,.78,.054),at(b,.78,-.054),at(a,.78,-.054),0x987747,0x809087);
    m.quad(at(a,.68,-.054),at(b,.68,-.054),at(b,.68,.054),at(a,.68,.054),0x64837a,0xb39663);
  }
  for(let j=0;j<4;j++){
    const phase=j*TAU/4;
    const vane=(t:number,s:number)=>at(phase+.73*t+s*(.024+.25*Math.sin(Math.PI*t)),.17+.54*t,.020+.048*Math.sin(Math.PI*t)*(1-Math.abs(s))+.028*s);
    for(let i=0;i<4;i++){
      const a=i/4,b=(i+1)/4;
      m.quad(vane(a,-1),vane(b,-1),vane(b,-.12),vane(a,-.12),0x8bb7a6,0x9ec5b1);
      m.quad(vane(a,-.12),vane(b,-.12),vane(b,1),vane(a,1),0x50938e,0x609f97);
    }
  }
  m.tube([0,0,-.077],[0,0,.045],.16,.20,0xa8895d,8,0x668279);
  m.tube([0,0,.045],[0,0,.102],.20,.115,0xc3a371,8,0x97764b);
  m.tube([0,0,.102],[0,0,.116],.115,.072,0x8ab4a0,8,0x5d8377);
  return m;
}

// Distances measured to the actual camera, not the avatar. Keep the
// hand-sized mechanical rotor detailed at typical interaction distance.
export function detailedPuzzleRotor(quality:RenderQuality,distance:number,previous?:boolean){
  const inner=quality==='high'?10:6.5,outer=quality==='high'?14:9;
  return distance<(previous===undefined?(inner+outer)*.5:previous?outer:inner);
}
