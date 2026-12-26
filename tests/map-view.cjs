const assert=require('node:assert/strict');
const {MAP_EXTENT,defaultMapView,mapViewBox,zoomMap,panMap,centerMapPlayer,constrainMapView,mapMarkerScale,MAP_MAX_ZOOM,frameMapRegion,mapCanvasSize}=require(process.argv[2]+'/map-view.js');
const d=defaultMapView();assert.deepEqual(mapViewBox(d),{x:0,y:0,span:MAP_EXTENT});assert.deepEqual(panMap(d,400,400,200),d);
const z=zoomMap(d,2,.25,.75);assert.equal(z.zoom,2);const b=mapViewBox(z);assert.equal(b.x+b.span*.25,MAP_EXTENT*.25);assert.equal(b.y+b.span*.75,MAP_EXTENT*.75);
const p=panMap(z,16,-20,200);assert(Math.abs(p.x-(z.x-16*(MAP_EXTENT/2)/200))<1e-8);assert(Math.abs(p.y-(z.y+20*(MAP_EXTENT/2)/200))<1e-8);
const limit=zoomMap(d,100);assert.equal(limit.zoom,MAP_MAX_ZOOM);assert.equal(mapViewBox(limit).span,MAP_EXTENT/MAP_MAX_ZOOM);assert.deepEqual(zoomMap(limit,.001),d);
for(const view of [panMap(limit,1e9,-1e9,200),panMap(limit,-1e9,1e9,200),centerMapPlayer(limit,0,MAP_EXTENT),centerMapPlayer(limit,MAP_EXTENT,0)]){
 const box=mapViewBox(view);assert(box.x>=0&&box.y>=0&&box.x+box.span<=MAP_EXTENT+1e-8&&box.y+box.span<=MAP_EXTENT+1e-8);
}
const player=centerMapPlayer(d,56,76);assert.deepEqual(player,{x:56,y:76,zoom:2});assert.equal(mapMarkerScale(d),1);assert.equal(mapMarkerScale(player),1/Math.sqrt(2));
assert.deepEqual(constrainMapView({x:NaN,y:0,zoom:2}),d);assert.deepEqual(zoomMap(d,NaN),d);assert.deepEqual(panMap(d,10,5,0),d);
assert.equal(MAP_MAX_ZOOM,6);
assert.equal(mapCanvasSize(844,390),310);assert.equal(mapCanvasSize(640,320),248);
for(const [w,h] of [[844,390],[640,320],[390,844],[320,568]]){
 const size=mapCanvasSize(w,h),available=Math.min(672,w*.94)-22;
 assert(size+50+(w<500?0:147)<=available);
}
for(const [x,y,X,Y] of [[2,42,45,77],[142,20,158,43],[45,3,150,110],[80,127,99,141]]){
 const v=frameMapRegion(x,y,X,Y),b=mapViewBox(v);
 assert(v.zoom>=1&&v.zoom<=6&&b.x<=x&&b.y<=y&&b.x+b.span>=X&&b.y+b.span>=Y);
}
assert.deepEqual(frameMapRegion(NaN,1,2,3),d);assert.deepEqual(frameMapRegion(2,1,1,3),d);
console.log('PASS: bounded map zoom/pan, cursor anchoring, self-centre, reset/clamp, marker scale, invalid input');
