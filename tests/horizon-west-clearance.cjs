const assert=require('node:assert/strict');
const dir=process.argv[2],{archipelago}=require(dir+'/landscape.js'),{staticBounds}=require(dir+'/static-visibility.js');
const spans=[],data=archipelago(spans).finish(),bounds=spans.map(s=>staticBounds(data.subarray(s.first*7,(s.first+s.count)*7)));
assert.equal(spans.length,63);
assert.equal(data.length,715092);
const gap=(b,min,max)=>Math.hypot(Math.max(min[0]-b.max[0],b.min[0]-max[0],0),Math.max(min[1]-b.max[2],b.min[2]-max[1],0));
// Broad physical west-region guard; all opaque horizon bounding boxes
// remain separated. Conservative dry-shore envelope adds a full 10m of
// visible sea, rather than a fictitious cliff against the new mainland.
for(const [i,b] of bounds.entries()){
 assert(gap(b,[-90,-34],[-43,1])>5,'nonplayable horizon enters wet region guard: '+i);
 assert(gap(b,[-85.5,-30],[-43,-3.25])>=10,'nonplayable horizon crowds new dry coast: '+i);
}
const moved=bounds[10];assert(moved.max[0]<-100&&moved.min[0]>-140);
assert(gap(moved,[bounds[11].min[0],bounds[11].min[2]],[bounds[11].max[0],bounds[11].max[2]])>0);
assert(gap(moved,[bounds[23].min[0],bounds[23].min[2]],[bounds[23].max[0],bounds[23].max[2]])>0);
if(process.argv[3]){
 const oldSpans=[],old=require(process.argv[3]+'/landscape.js').archipelago(oldSpans).finish();
 assert.deepEqual(spans,oldSpans);
 for(const [i,s] of spans.entries()){
  const a=old.subarray(s.first*7,(s.first+s.count)*7),b=data.subarray(s.first*7,(s.first+s.count)*7);
  if(i===10){assert.notDeepEqual(a,b);assert.equal(gap(staticBounds(a),[-90,-34],[-43,1]),0);}
  else assert.deepEqual(a,b,'only affected near horizon span changes: '+i);
 }
}
console.log('PASS one moved ridge, unchanged vertex/span budget, no backdrop enters new western region, >10m conservative dry-coast sea clearance');
