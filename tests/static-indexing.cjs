const assert=require('node:assert/strict');
const dir=process.argv[2],{terrain,village}=require(dir+'/scenery.js'),{partitionStaticTriangles,packStaticParts,indexStaticTriangles}=require(dir+'/static-visibility.js');
const t=partitionStaticTriangles(terrain().finish()),c=packStaticParts(village().crowns.map(p=>p.mesh.finish()));
let bytesSaved=0;
for(const {data,ranges} of [t,c]){
 const indexed=indexStaticTriangles(data);assert(indexed,'current terrain/crown layer within portable uint16 budget');
 assert(indexed.indices instanceof Uint16Array && indexed.indices.length===data.length/7);
 assert(indexed.data.length/7<=65536);
 const original=new Uint32Array(data.buffer,data.byteOffset,data.length),packed=new Uint32Array(indexed.data.buffer,indexed.data.byteOffset,indexed.data.length);
 for(let i=0;i<indexed.indices.length;i++){
  const n=indexed.indices[i]*7;
  assert(n+7<=packed.length);
  for(let j=0;j<7;j++)assert.equal(packed[n+j],original[i*7+j],'exact original triangle and all attribute bits');
 }
 for(const r of ranges)assert(!(r.first%3)&&!(r.count%3)&&r.first+r.count<=indexed.indices.length,'range offsets refer to 16-bit index elements');
 const saved=data.byteLength-indexed.data.byteLength-indexed.indices.byteLength;assert(saved>0);bytesSaved+=saved;
}
// Position alone insufficient: color, wind/opacity and signed-zero
// attributes all remain independent, whereas exact copies share an index.
const a=Float32Array.from([0,2,3,.4,.5,.6,1]),b=a.slice(),c0=a.slice(),d=a.slice();b[3]=.8;c0[6]=.9;d[0]=-0;
const mesh=new Float32Array(12*7);for(let i=0;i<12;i++)mesh.set([a,b,c0,d][i%4],i*7);
const p=indexStaticTriangles(mesh);assert(p);assert.equal(p.data.length/7,4);assert.deepEqual([...p.indices],Array.from({length:12},(_,i)=>i%4));
// Explicit portable fallback (no wrapped uint16 indices on grown world).
const large=new Float32Array(65538*7);for(let i=0;i<65538;i++)large[i*7]=i;
assert.equal(indexStaticTriangles(large),null);
// If the layer has no reusable vertices, indexing costs memory; old path.
const unique=new Float32Array(6*7);for(let i=0;i<6;i++)unique[i*7]=i;
assert.equal(indexStaticTriangles(unique),null);
console.log('PASS exact ordered attributes, no quantization/reorder, original cull spans, uint16 overflow/no-benefit fallback; static upload bytes saved:',bytesSaved);
