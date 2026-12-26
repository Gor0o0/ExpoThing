const assert=require('node:assert/strict'),{mat4}=require('gl-matrix');
const dir=process.argv[2],S=require(dir+'/scenery.js'),L=require(dir+'/landscape.js'),V=require(dir+'/static-visibility.js');
const terrain=V.partitionStaticTriangles(S.terrain().finish()),v=S.village(),data=v.mesh.finish(),end=v.trunks.reduce((n,t)=>n+t.count,0);
const layers=[{data:terrain.data,ranges:terrain.ranges,block:192,rift:true,cap:Infinity},{data,ranges:V.orderedStaticRanges(data,end),block:96,rift:false,cap:4}];
let saved=0,reduced=0,total=0,maxDraws=0;
const refs=rs=>rs.reduce((n,r)=>n+r.count,0),covers=(runs,r)=>runs.some(x=>x.first<=r.first&&x.first+x.count>=r.first+r.count);
// Actual world geometry, random camera headings/sweeps, varied heights,
// portrait/landscape perspective, full rift motion bound. Every omitted
// fine range must lie completely outside one conservative clip plane.
for(const layer of layers){
 const partition=V.refineStaticRanges(layer.data,layer.ranges,layer.block);
 for(const {coarse,children} of partition){
  let first=coarse.first;for(const c of children){assert.equal(c.first,first);assert.equal(c.bounds.count,c.count);assert.equal(c.count%3,0);first+=c.count;for(let k=0;k<3;k++)assert(c.bounds.min[k]>=coarse.bounds.min[k]&&c.bounds.max[k]<=coarse.bounds.max[k]);assert(c.bounds.maxWind<=coarse.bounds.maxWind);}
  assert.equal(first,coarse.first+coarse.count);
 }
 for(const pos of [[0,20],[-74,2.1],[-26,-58.8],[60,-44],[12,-28],[-12,-30.3]])for(let i=0;i<16;i++){
  const a=i*Math.PI/8,roll=(i%3-1)*.12,pitch=.12+(i%4)*.18,dist=6+i%3*3,view=mat4.create(),proj=mat4.create();
  mat4.perspective(proj,i%2===0?1:1.22,i%2===0?2.16:.65,.075,720);
  mat4.lookAt(view,[pos[0]+Math.sin(a)*dist,4+Math.sin(pitch)*dist,pos[1]+Math.cos(a)*dist],[pos[0],4,pos[1]],[-Math.cos(a)*roll,1,Math.sin(a)*roll]);mat4.multiply(proj,proj,view);
  const clip=V.clipFrustum(proj),rift=layer.rift&&i%3===0?1:0,old=V.visibleStaticRanges(layer.ranges,clip,rift,layer.cap),next=V.visibleRefinedStaticRanges(partition,clip,rift,layer.cap);
  assert(next.length<=old.length&&refs(next)<=refs(old),'draw/ref budget never worsens');maxDraws=Math.max(maxDraws,next.length);saved+=refs(old)-refs(next);total+=refs(old);if(refs(next)<refs(old))reduced++;
  let last=0;for(const r of next){assert(r.first>=last&&r.first%3===0&&r.count%3===0);last=r.first+r.count;}
  for(const p of partition)for(const c of p.children)if(V.staticVisible(c.bounds,clip,rift))assert(covers(next,c),'visible child omitted');
 }
 // An invalid or empty camera frustum fails open to every original triangle.
 assert.deepEqual(V.visibleRefinedStaticRanges(partition,V.clipFrustum(new Float32Array(16).fill(NaN)),0),[{first:layer.ranges[0].first,count:layer.data.length/7-layer.ranges[0].first}]);
}
assert(saved>0&&reduced>0&&maxDraws>0);
const spans=[],horizon=L.archipelago(spans).finish(),indexed=V.indexStaticTriangles(horizon);assert(indexed,'portable horizon indices fit uint16');
const a=new Uint32Array(horizon.buffer,horizon.byteOffset,horizon.length),b=new Uint32Array(indexed.data.buffer,indexed.data.byteOffset,indexed.data.length);
for(let i=0;i<indexed.indices.length;i++)for(let j=0;j<7;j++)assert.equal(a[i*7+j],b[indexed.indices[i]*7+j]);
for(const span of spans)assert(span.first%3===0&&span.count%3===0&&span.first+span.count<=indexed.indices.length);
const bytesSaved=horizon.byteLength-indexed.data.byteLength-indexed.indices.byteLength;assert(bytesSaved>0);
console.log('PASS order-preserving refinement, 192 camera/layer scenarios, all visible fine bounds retained, no extra draws or refs; saved',saved,'of',total,'triangle refs across',reduced,'views; exact indexed horizon',bytesSaved,'bytes saved');
