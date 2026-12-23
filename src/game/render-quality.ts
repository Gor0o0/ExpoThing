export type RenderQuality='high'|'balanced';
// Keep the scene raster scale unchanged. Balanced bloom is low frequency,
// so a smaller pair of blur targets saves pixels without lowering the
// resolution of the actual character, level or source effect geometry.
export function renderTargetSizes(w:number,h:number,quality:RenderQuality){
  const maxPixels=1920*1080;
  const down=Math.min(1,Math.sqrt(maxPixels/Math.max(1,w*h)),2560/Math.max(1,w,h))*(quality==='balanced'?.75:1);
  const sceneWidth=Math.max(1,Math.round(w*down)),sceneHeight=Math.max(1,Math.round(h*down));
  const divisor=quality==='balanced'?3:2;
  const bloomWidth=Math.max(1,Math.round(sceneWidth/divisor)),bloomHeight=Math.max(1,Math.round(sceneHeight/divisor));
  // Retain the previous blur radius in UV/screen units for both presets.
  return {sceneWidth,sceneHeight,bloomWidth,bloomHeight,bloomStepY:2.1/Math.max(1,Math.round(sceneHeight/2))};
}
