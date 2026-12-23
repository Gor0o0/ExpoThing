import { clamp } from './mesh';
export const startZ = 20;
export const pathX = (z: number) => 4 * Math.sin((20 - z) * 0.16) + 1.8 * Math.sin((20 - z) * 0.3);
export const radius = (x: number, z: number) =>
  Math.hypot(x, z) + 2 * Math.sin(x * 0.31) * Math.sin(z * 0.27);
export function height(x: number, z: number) {
  const r = radius(x, z);
  const hills =
    3.4 +
    1.35 * Math.sin(x * 0.13 + z * 0.09) +
    0.8 * Math.sin(z * 0.23 + x * 0.08) +
    0.42 * Math.cos(x * 0.34 - z * 0.16) +
    3.6 * Math.exp(-((x + 12) ** 2 + (z - 2) ** 2) / 110);
  return hills * clamp((51 - r) / 10) - Math.max(0, r - 50) * 0.29;
}
export const gems = [
  [pathX(13), 13],
  [pathX(2), 2],
  [-10, 3],
  [16, 8],
  [-18, 23],
  [4, 36],
  [32, 19],
  [27, -7],
  [6, -26],
  [-17, -19],
  [-37, -2],
  [-25, 12],
];
export const mills = [
  [-10, -2, 0.96],
  [19, -15, 0.82],
  [-24, -23, 0.68],
];
export const houses = [
  [-18, -4],
  [-21, 1],
  [-16, 6],
  [12, -17],
  [17, -23],
  [24, -19],
  [-31, -14],
];
export const trees = [
  [-9.2, 14, 1.02],
  [10, 10, 0.87],
  [12, 14, 1.3],
  [-13, 17, 0.8],
  [6, -4, 1],
  [-4, -10, 0.8],
  [-15, 10, 0.65],
  [-22, 8, 1.2],
  [-9, -17, 1.3],
  [14, -9, 1.3],
  [22, 4, 1.3],
  [27, 14, 1],
  [-28, -7, 1.4],
  [-32, 9, 1],
  [-21, 19, 1],
  [21, 24, 1.4],
  [9, 32, 1],
  [-6, 34, 1.5],
  [-11, 31, 0.9],
  [-29, 19, 0.78],
  [34, -3, 0.96],
  [33, -15, 1.4],
  [-15, -30, 1],
  [4, -33, 1.4],
];
// A continuous camera clearance weight for a canopy's actual 3D
// bounding ellipsoid. Only foliage between the lens and subject fades.
export function crownVisibility(eye:readonly number[],target:readonly number[],center:readonly number[],scale:number){
  const r=[3.9*scale,2.50*scale,3.8*scale];
  const a=eye.map((v,i)=>(v-center[i])/r[i]),b=target.map((v,i)=>(v-center[i])/r[i]);
  const v=b.map((value,i)=>value-a[i]);
  const t=clamp(-a.reduce((sum,value,i)=>sum+value*v[i],0)/Math.max(1e-6,v.reduce((sum,value)=>sum+value*value,0)),0,1);
  // A canopy behind the subject must never fade simply because its
  // bounding sphere happens to be near the camera ray's continuation.
  if(t>.94)return 1;
  const d=Math.hypot(...a.map((value,i)=>value+v[i]*t));
  const q=clamp((d-.80)/.42),sm=q*q*(3-2*q);
  return .055+.945*sm;
}
export const obstacles = [
  ...trees.map(([x, z, s]) => [x, z, 0.35 * s]),
  ...mills.map(([x, z, s]) => [x, z, 2.1 * s]),
  ...houses.map(([x, z]) => [x, z, 2.05]),
];

// A small skyward route near the spawn. Top surfaces are shared by physics and renderer.
export const platforms = [
  { x: 3, z: 15, y: 5.25, r: 1.65 },
  { x: 3, z: 10, y: 6.55, r: 1.65 },
  { x: 3, z: 4, y: 7.85, r: 1.9 },
  { x: 3, z: -5, y: 13.6, r: 2.0 },
  { x: 3, z: -13, y: 14.4, r: 2.2 },
];
export const currents = [{ x: 3, z: 4, r: 2.1, base: 7.75, top: 16.3 }];
export const skyGems = [1, 3, 4].map(i => platforms[i]);
export const crystalPositions = [
  ...gems.map(([x, z]) => ({ x, z, y: height(x, z) + 1.08 })),
  ...skyGems.map(p => ({ x: p.x, z: p.z, y: p.y + 1.08 })),
];
export const enemySpawns = [
  [-6, 10], [10, 4], [-9, -6], [13, 19], [21, 10], [-12, 27],
];
