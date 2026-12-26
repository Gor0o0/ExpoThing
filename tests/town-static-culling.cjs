const assert=require('node:assert/strict');
const dir=process.argv[2],{village}=require(dir+'/scenery.js'),{orderedStaticRanges,clipFrustum,staticVisible,visibleStaticRanges}=require(dir+'/static-visibility.js');
const v=village(),n=v.trunks.reduce((sum,t)=>sum+t.count,0),original=v.mesh.finish(),head=original.slice(0,n*7),tail=original.slice(n*7),ranges=orderedStaticRanges(original,n);
assert(ranges.length>2 && ranges.every(r=>!(r.first%3)&&!(r.count%3)&&r.bounds.count===r.count));
let cursor=n;for(const r of ranges){assert.equal(r.first,cursor);cursor+=r.count;}assert.equal(cursor,original.length/7);
assert.deepEqual(original.slice(0,n*7),head,'trunk vertex order and fade offsets remain bit-identical');
assert.deepEqual(original.slice(n*7),tail,'all original opaque vertices remain in bit-identical order');
let omitted=0;
for(const m of [
 [1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],
 [.845841,0,0,0,0,1.815513,-.127677,-.127651,0,-.233663,-.992026,-.991819,0,-4.78842,25.606997,25.751646],
 [-.125735,.234657,.980750,.980545,0,1.815042,-.129661,-.129634,.836444,.035274,.147427,.147396,-5.652705,-2.331367,29.755608,29.899393],
 [-.425768,-.125752,-.877702,-.877519,-.086657,1.929718,-.021177,-.021172,-.783709,-.145057,.479174,.479074,17.099554,-15.012826,5.46355,5.612396]
]){
 const clip=clipFrustum(m),selected=visibleStaticRanges(ranges,clip,0,4);
 assert(selected.length<=4&&selected.every(s=>s.first>=n&&s.first+s.count<=original.length/7&&!(s.first%3)&&!(s.count%3)));
 for(const r of ranges){
  if(selected.some(s=>s.first<=r.first&&s.first+s.count>=r.first+r.count))continue;
  assert(!staticVisible(r.bounds,clip));
  // Mode 5 displaces only x by wind; verify all of omitted object's
  // conservative wind-expanded vertices are outside a common clip plane.
  const pad=.05+1.63*r.bounds.maxWind;
  const data=original.subarray(r.first*7,(r.first+r.count)*7);
  assert(clip.some(([x,y,z,w])=>{
   for(let i=0;i<data.length;i+=7)if(x*data[i]+y*data[i+1]+z*data[i+2]+w+pad*(Math.abs(x)+Math.abs(y)+Math.abs(z))>=0)return false;return true;
  }));
  omitted+=r.count;
 }
}
assert(omitted>tail.length/7);
const invalid=visibleStaticRanges(ranges,clipFrustum(new Float32Array(16).fill(NaN)),0,4);
assert.deepEqual(invalid,[{first:n,count:tail.length/7}],'invalid camera fails open');
console.log('PASS town static culling: exact ordered opaque vertices, immutable trunk prefix, actual clip plane wind envelopes, capped at 4 spans, invalid-camera fallback; omitted',omitted);
