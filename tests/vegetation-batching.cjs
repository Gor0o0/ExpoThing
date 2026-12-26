const assert=require('node:assert/strict');
const dir=process.argv[2],{village,meadow}=require(dir+'/scenery.js'),{packStaticParts,appendStaticRange,staticBounds,staticVisible,clipFrustum}=require(dir+'/static-visibility.js');
const crowns=village().crowns,tiles=meadow();
const clips=[
 [1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],
 [.845841,0,0,0,0,1.815513,-.127677,-.127651,0,-.233663,-.992026,-.991819,0,-4.78842,25.606997,25.751646],
 [-.125735,.234657,.980750,.980545,0,1.815042,-.129661,-.129634,.836444,.035274,.147427,.147396,-5.652705,-2.331367,29.755608,29.899393],
 [-.425768,-.125752,-.877702,-.877519,-.086657,1.929718,-.021177,-.021172,-.783709,-.145057,.479174,.479074,17.099554,-15.012826,5.46355,5.612396]
].map(clipFrustum);
let reductions=0;
for(const parts of [crowns,tiles]){
 const data=parts.map(p=>p.mesh.finish()),pack=packStaticParts(data);
 let cursor=0;
 for(const [i,r] of pack.ranges.entries()){
  assert.equal(r.first,cursor);cursor+=r.count;
  assert.equal(r.count,data[i].length/7);
  assert.deepEqual(r.bounds,staticBounds(data[i]));
  assert.deepEqual(pack.data.subarray(r.first*7,cursor*7),data[i],'all positions, colors, wind and source order preserved');
 }
 assert.equal(cursor,pack.data.length/7);
 for(const clip of clips)for(const rift of [0,1])for(const soft of [false,true]){
  const expected=pack.ranges.filter((r,i)=>staticVisible(r.bounds,clip,rift)&&(!soft||i%4!==2));
  const selected=[];
  for(const r of expected)appendStaticRange(selected,r);
  const oldIndices=expected.flatMap(r=>Array.from({length:r.count},(_,i)=>r.first+i));
  const newIndices=selected.flatMap(r=>Array.from({length:r.count},(_,i)=>r.first+i));
  assert.deepEqual(newIndices,oldIndices,'exact ordered vertex sequence; do not merge over rejected or soft bounds');
  assert(selected.length<=expected.length);reductions+=expected.length-selected.length;
 }
}
const ranges=[];appendStaticRange(ranges,{first:0,count:3});appendStaticRange(ranges,{first:3,count:0});appendStaticRange(ranges,{first:3,count:6});appendStaticRange(ranges,{first:12,count:3});
assert.deepEqual(ranges,[{first:0,count:9},{first:12,count:3}]);
assert(reductions>0);
console.log('PASS vegetation packed bitwise attributes, identical bounds, ordered no-gap visible ranges, and independent soft draws', {crowns:crowns.length,tiles:tiles.length,reductions});
