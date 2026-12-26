const assert=require('node:assert/strict');
const path=process.argv[2],{RouteTrail,routeTrailReview,routeTrailClearSummary,TRAIL_MAX_POINTS}=require(path+'/route-trail.js');
const {WORLD_MAP}=require(path+'/world-regions.js');
const {mapViewBox,MAP_MAX_ZOOM}=require(path+'/map-view.js');
const p=(x,z,segment)=>({x,z,segment});
const inset=(x,z)=>({x:x-WORLD_MAP.minX,z:z-WORLD_MAP.minZ});
function fits(points,review){
 const box=mapViewBox(review.view);
 assert(review.view.zoom>=1&&review.view.zoom<=MAP_MAX_ZOOM);
 for(const point of points){const {x,z}=inset(point.x,point.z);assert(x>=box.x-1e-8&&x<=box.x+box.span+1e-8&&z>=box.y-1e-8&&z<=box.y+box.span+1e-8,[point,box]);}
}
assert.equal(routeTrailReview([]),null);
const single=[p(0,0,1)],one=routeTrailReview(single);assert.equal(one.distance,0);assert.equal(one.segments,1);fits(single,one);
const points=[p(0,0,1),p(3,4,1),p(6,4,1),p(30,40,2),p(30,44,2)];
const before=JSON.stringify(points),r=routeTrailReview(points);assert.equal(r.distance,12);assert.equal(r.segments,2);fits(points,r);assert.equal(JSON.stringify(points),before);
for(const line of [[p(0,0,1),p(0,20,1)],[p(0,0,1),p(20,0,1)],[p(WORLD_MAP.minX,WORLD_MAP.minZ,1),p(WORLD_MAP.minX+WORLD_MAP.extent,WORLD_MAP.minZ+WORLD_MAP.extent,2)]]){
 const view=routeTrailReview(line);fits(line,view);
}
assert.equal(routeTrailReview([p(NaN,0,1)]),null);
assert.equal(routeTrailReview([p(0,0,1),p(NaN,2,1),p(7,8,1)]).distance,0,'invalid sample cannot be bridged');
const t=new RouteTrail();const at=(x,z=0,epoch=0,travelZone='mainland')=>({x,z,routeEpoch:epoch,travelZone});
t.toggleRecording(at(0));for(let i=0;i<600;i++)t.sample(at(i%2?2:0));
let s=t.snapshot();assert.equal(s.points.length,TRAIL_MAX_POINTS);assert.equal(routeTrailReview(s.points).distance,(TRAIL_MAX_POINTS-1)*2);fits(s.points,routeTrailReview(s.points));
t.toggleVisibility();assert(!t.snapshot().visible&&t.snapshot().recording);assert.deepEqual(routeTrailReview(t.snapshot().points),routeTrailReview(s.points));
t.toggleRecording(at(2));t.toggleRecording(at(30,35,1));t.sample(at(33,39,1));s=t.snapshot();assert(routeTrailReview(s.points).segments>=2);fits(s.points,routeTrailReview(s.points));
t.clear();assert.equal(routeTrailReview(t.snapshot().points),null);
console.log('PASS retained trail approximate segment length, single/straight/edge framing, no teleport bridges, cap/hidden/clear, immutable samples');

// The prompt tracks an actual snapshot without changing path, visibility,
 // recording state or any save, including active recording outside bounds.
for(const recording of [false,true])for(const visible of [false,true])for(const n of [0,1,2,240]){
 const points=Array.from({length:n},(_,i)=>p(i%2,0,i+1));
 const snapshot={recording,visible,points},before=JSON.stringify(snapshot);
 const prompt=routeTrailClearSummary(snapshot);
 assert.equal(!!prompt,recording||n>0);
 if(prompt){assert(prompt.includes('Метки и прогресс сохранятся.'));if(n)assert(prompt.includes('Точек: '+n+'.'));if(recording&&n)assert(prompt.includes('Запись остановится.'));}
 assert.equal(JSON.stringify(snapshot),before);
}
console.log('PASS 16 trail-clear prompt states; inactive empty disabled, active empty handled, recording/path/visibility untouched');
