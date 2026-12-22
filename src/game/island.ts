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
export const obstacles = [
  ...trees.map(([x, z, s]) => [x, z, 0.35 * s]),
  ...mills.map(([x, z, s]) => [x, z, 2.1 * s]),
  ...houses.map(([x, z]) => [x, z, 2.05]),
];
