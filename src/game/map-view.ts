import {WORLD_MAP} from './world-regions';
export const MAP_EXTENT=WORLD_MAP.extent,MAP_MAX_ZOOM=6,MAP_ZOOM_STEP=1.35;
export type MapView={x:number;y:number;zoom:number};
export const defaultMapView=():MapView=>({x:MAP_EXTENT/2,y:MAP_EXTENT/2,zoom:1});
const clamp=(v:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,v));
export function constrainMapView(view:MapView):MapView{
  if(!Number.isFinite(view.x+view.y+view.zoom))return defaultMapView();
  const zoom=clamp(view.zoom,1,MAP_MAX_ZOOM),half=MAP_EXTENT/(zoom*2);
  return {x:clamp(view.x,half,MAP_EXTENT-half),y:clamp(view.y,half,MAP_EXTENT-half),zoom};
}
export function mapViewBox(view:MapView){
  const v=constrainMapView(view),span=MAP_EXTENT/v.zoom;
  return {x:v.x-span/2,y:v.y-span/2,span};
}
// Zoom at a normalized point, keeping the underlying world position fixed
// unless clamped to the coast of the full map.
export function zoomMap(view:MapView,factor:number,anchorX=.5,anchorY=.5){
  if(!Number.isFinite(factor+anchorX+anchorY)||factor<=0)return view;
  const v=constrainMapView(view),zoom=clamp(v.zoom*factor,1,MAP_MAX_ZOOM);
  const old=MAP_EXTENT/v.zoom,next=MAP_EXTENT/zoom;
  return constrainMapView({x:v.x+(clamp(anchorX,0,1)-.5)*(old-next),y:v.y+(clamp(anchorY,0,1)-.5)*(old-next),zoom});
}
export function panMap(view:MapView,dx:number,dy:number,pixels:number){
  if(!Number.isFinite(dx+dy+pixels)||pixels<=0)return view;
  const v=constrainMapView(view),scale=MAP_EXTENT/(pixels*v.zoom);
  return constrainMapView({x:v.x-dx*scale,y:v.y-dy*scale,zoom:v.zoom});
}
// Pinch is simultaneously a zoom and a translation. Preserve the world
// point at the previous contact midpoint under the new midpoint, except
// where the existing map bounds require clamping. Coordinates are local
// to the actual canvas, not the enclosing screen or modal.
export type MapPoint={x:number;y:number};
export function pinchMap(view:MapView,beforeA:MapPoint,beforeB:MapPoint,afterA:MapPoint,afterB:MapPoint,width:number,height=width){
  const values=[beforeA.x,beforeA.y,beforeB.x,beforeB.y,afterA.x,afterA.y,afterB.x,afterB.y,width,height];
  if(!values.every(Number.isFinite)||width<=0||height<=0)return view;
  const before=Math.hypot(beforeA.x-beforeB.x,beforeA.y-beforeB.y),after=Math.hypot(afterA.x-afterB.x,afterA.y-afterB.y);
  if(before<=8||after<=8)return view;
  const v=constrainMapView(view),zoom=clamp(v.zoom*after/before,1,MAP_MAX_ZOOM),old=MAP_EXTENT/v.zoom,next=MAP_EXTENT/zoom;
  const u0=(beforeA.x+beforeB.x)/(2*width)-.5,v0=(beforeA.y+beforeB.y)/(2*height)-.5;
  const u1=(afterA.x+afterB.x)/(2*width)-.5,v1=(afterA.y+afterB.y)/(2*height)-.5;
  return constrainMapView({x:v.x+u0*old-u1*next,y:v.y+v0*old-v1*next,zoom});
}
export function centerMapPlayer(view:MapView,x:number,y:number){
  return constrainMapView({x,y,zoom:Math.max(view.zoom,2)});
}
export const mapMarkerScale=(view:MapView)=>1/Math.sqrt(constrainMapView(view).zoom);

// Frame a real public geographic region, independent of the current view.
// This only changes map framing, not the live player's position or waypoint.
export function frameMapRegion(minX:number,minY:number,maxX:number,maxY:number){
  if(![minX,minY,maxX,maxY].every(Number.isFinite)||minX>=maxX||minY>=maxY)return defaultMapView();
  const span=Math.max(maxX-minX,maxY-minY)*1.18+3;
  return constrainMapView({x:(minX+maxX)/2,y:(minY+maxY)/2,zoom:MAP_EXTENT/span});
}
export function mapCanvasSize(width:number,height:number){
  // Reserve a real 44px rail and 6px gap outside the square canvas.
  const vertical=width<500,available=Math.min(672,width*.94)-22;
  const maxWidth=vertical?available-50:Math.min(Math.floor(width*.52),available-50-135-12);
  return Math.max(150,Math.floor(Math.min(310,maxWidth,vertical?height*.45:height-72)));
}
