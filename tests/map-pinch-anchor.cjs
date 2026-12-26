const assert=require('node:assert/strict');
const {defaultMapView,mapViewBox,zoomMap,panMap,pinchMap,MAP_EXTENT,MAP_MAX_ZOOM,mapCanvasSize}=require(process.argv[2]+'/map-view.js');
const eq=(a,b)=>assert(Math.abs(a-b)<1e-8,[a,b]);
const p=(x,y)=>({x,y});
const midpoint=(a,b)=>p((a.x+b.x)/2,(a.y+b.y)/2);
const worldAt=(view,point,w,h=w)=>{const box=mapViewBox(view);return p(box.x+box.span*point.x/w,box.y+box.span*point.y/h);};
for(const [w,h] of [[844,390],[640,320],[390,844],[320,568]]){
 const size=mapCanvasSize(w,h),view=zoomMap(defaultMapView(),2.3);
 for(const [x,y] of [[.23,.67],[.72,.24],[.68,.74],[.36,.33]]){
  const beforeA=p(size*(x-.11),size*y),beforeB=p(size*(x+.11),size*y);
  for(const [scale,dx,dy] of [[1.55,0,0],[1.35,.04,-.03],[.80,-.04,.02],[1,.06,.02]]){
   const afterA=p(size*(x+dx-.11*scale),size*(y+dy)),afterB=p(size*(x+dx+.11*scale),size*(y+dy));
   const a=worldAt(view,midpoint(beforeA,beforeB),size),v=pinchMap(view,beforeA,beforeB,afterA,afterB,size);
   const b=worldAt(v,midpoint(afterA,afterB),size);
   eq(v.zoom,view.zoom*scale);eq(a.x,b.x);eq(a.y,b.y);
   // RN can report the two pointer changes sequentially; unconstrained
   // result is mathematically identical to processing the pair at once.
   const half=pinchMap(view,beforeA,beforeB,afterA,beforeB,size);
   const split=pinchMap(half,beforeB,afterA,afterB,afterA,size);
   eq(v.x,split.x);eq(v.y,split.y);eq(v.zoom,split.zoom);
   if(scale>1&&dx===0&&dy===0){
    const old=zoomMap(panMap(view,0,0,size),scale),drift=worldAt(old,midpoint(afterA,afterB),size);
    assert(Math.hypot(a.x-drift.x,a.y-drift.y)>1,'old center zoom loses off-center focal point');
   }
  }
 }
}
const d=defaultMapView();
for(const view of [d,zoomMap(d,6),zoomMap(d,3,.01,.99)]){
 for(const [a,b,A,B] of [[p(10,10),p(20,10),p(-1e5,-1e5),p(1e5,1e5)],[p(-100,30),p(100,30),p(1,2),p(10,2)],[p(10,20),p(100,20),p(-1e5,20),p(-1e5+100,20)]]){
  const next=pinchMap(view,a,b,A,B,200);
  assert(next.zoom>=1&&next.zoom<=MAP_MAX_ZOOM);
  const box=mapViewBox(next);assert(box.x>=0&&box.y>=0&&box.x+box.span<=MAP_EXTENT+1e-8&&box.y+box.span<=MAP_EXTENT+1e-8);
 }
}
for(const bad of [NaN,Infinity,-1,0])assert.equal(pinchMap(d,p(10,10),p(40,40),p(0,0),p(100,100),bad),d);
assert.equal(pinchMap(d,p(10,10),p(11,10),p(0,0),p(100,100),200),d);
assert.equal(pinchMap(d,p(10,10),p(40,40),p(NaN,0),p(100,100),200),d);
console.log('PASS 64 off-center scale/translate/zoom-out cases across 4 sizes, sequential packets, clamp/invalid and measured old-center drift');
