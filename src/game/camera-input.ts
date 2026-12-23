import { clamp } from './mesh';

// True is the new default requested for touch and mouse. False restores
// the previous version's direction on both axes.
export const DEFAULT_CAMERA_INVERTED = true;

export function dragCamera(yaw: number, pitch: number, dx: number, dy: number, inverted: boolean) {
  const sign = inverted ? 1 : -1;
  return {yaw: yaw + sign * dx * .006, pitch: clamp(pitch + sign * dy * .005, -.12, 1.02)};
}
