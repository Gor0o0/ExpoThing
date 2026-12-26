import type {RenderQuality} from './render-quality';

// Preserve the original preset for fresh installs and malformed/older saves.
export const DEFAULT_RENDER_QUALITY:RenderQuality='high';
export function validateQuality(raw:unknown):RenderQuality{
  return raw==='balanced'?'balanced':DEFAULT_RENDER_QUALITY;
}
