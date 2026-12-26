const assert=require('node:assert/strict');
const path=process.argv[2],previous=process.argv[3];
const {archipelago}=require(path+'/landscape.js'),{staticBounds}=require(path+'/static-visibility.js');
const spans=[],data=archipelago(spans).finish(),slice=(d,s)=>d.subarray(s.first*7,(s.first+s.count)*7);
assert.equal(spans.length,63);assert.equal(data.length,715092);assert.deepEqual(data,archipelago().finish());
const shipGap=(b,x,z)=>Math.hypot(Math.max(b.min[0]-x,x-b.max[0],0),Math.max(b.min[2]-z,z-b.max[2],0));
const bounds=spans.map(s=>staticBounds(slice(data,s)));
const {height}=require(path+'/island.js'),{worldContains}=require(path+'/world-regions.js');
let dry=0,clearance=Infinity;
for(let x=-100;x<=100;x+=.5)for(let z=-90;z<=80;z+=.5){
 if(!(height(x,z)>.75 && (worldContains('mainland',x,z)||worldContains('islet',x,z))))continue;
 dry++;
 for(let i=15;i<28;i++){const gap=shipGap(bounds[i],x,z);clearance=Math.min(clearance,gap);assert(gap>=10,'middle silhouette crowds dry ground '+i);}
}
let upperVariation=0;
for(let i=15;i<28;i++){
 const a=slice(data,spans[i]);assert.equal(a.length,28*17*3*7);
 for(let j=0;j<a.length;j+=21){
   assert(a.subarray(j,j+21).every(Number.isFinite));
   const u=[a[j+7]-a[j],a[j+8]-a[j+1],a[j+9]-a[j+2]];
   const v=[a[j+14]-a[j],a[j+15]-a[j+1],a[j+16]-a[j+2]];
   assert(Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])>1e-6,'degenerate strata');
   for(let q=0;q<3;q++)assert.equal(a[j+q*7+6],0);
 }
 // Measure the highest full ring before the crown. Each ridge or mesa
 // has a meaningful non-flat crest, not an identical horizontal cap.
 const ys=[];for(let j=28*7*6*7;j<(28*8*6*7);j+=7)ys.push(a[j+1]);
 let spread=Math.max(...ys)-Math.min(...ys);upperVariation+=spread;assert(spread>1.3);
}
if(previous){
 const oldSpans=[],old=require(previous+'/landscape.js').archipelago(oldSpans).finish();assert.deepEqual(spans,oldSpans);
 let changed=0,unchanged=0;
 for(const [i,s] of spans.entries()){
   const a=slice(old,s),b=slice(data,s);
   if(i<15||i>=28){assert.deepEqual(a,b,'exact unchanged span '+i);unchanged++;continue;}
   changed++;assert.notDeepEqual(a,b);
   // Original two shore rings and their colours are exact. No
   // expansion of the horizontal silhouette footprint, so its existing
   // conservative clearance from all connected land is unchanged.
   assert.deepEqual(a.subarray(0,28*6*7),b.subarray(0,28*6*7),'unchanged coast strip '+i);
   const before=staticBounds(a),after=bounds[i];
   for(const k of [0,2]){assert(after.min[k]>=before.min[k]-1e-4);assert(after.max[k]<=before.max[k]+1e-4);}
   assert(after.max[1]>before.max[1]*.82&&after.max[1]<before.max[1]*1.3);
 }
 assert.equal(changed,13);assert.equal(unchanged,50);
 const O=require(previous+'/island.js'),R=require(previous+'/world-regions.js');
 let count=0;for(let x=-100;x<=100;x+=.5)for(let z=-90;z<=80;z+=.5){
  assert.equal(height(x,z),O.height(x,z));
  for(let zone of ['mainland','islet'])assert.equal(worldContains(zone,x,z),R.worldContains(zone,x,z));count++;
 }
 console.log('Exact 50/63 spans, 13 middle only, original shores; '+count+' terrain and world-mask samples identical');
}
console.log('PASS 13 weathered middle landforms, total 102156 refs/2,860,368 bytes unchanged, upland clearance '+clearance.toFixed(2)+'m over '+dry+' dry samples, crest spread '+(upperVariation/13).toFixed(2)+'m');
