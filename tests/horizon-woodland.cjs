const assert=require('node:assert/strict');
const {Buffer}=require('node:buffer');
const dir=process.argv[2],{archipelago}=require(dir+'/landscape.js'),{staticBounds,indexStaticTriangles}=require(dir+'/static-visibility.js');
const spans=[],rendered=archipelago(spans).finish();
const woodland=new Set([0,2,4,5,7,9,10,12,14]);
assert.equal(spans.length,63);
assert.equal(rendered.length/7,102156);
const packed=indexStaticTriangles(rendered);
assert.equal(packed.data.length/7,19026);
assert.equal(packed.data.byteLength+packed.indices.byteLength,737040);
const view=(d,s)=>d.subarray(s.first*7,(s.first+s.count)*7);
const same=(a,b)=>a.length===b.length&&Buffer.from(a.buffer,a.byteOffset,a.byteLength).equals(Buffer.from(b.buffer,b.byteOffset,b.byteLength));
const i0=require(dir+'/island.js'),r0=require(dir+'/world-regions.js');
let old,oldSpans=[],origHeight,origRegions;
if(process.argv[3]){
  old=require(process.argv[3]+'/landscape.js').archipelago(oldSpans).finish();
  assert.deepEqual(spans,oldSpans,'same span count/order/refs');
  const op=indexStaticTriangles(old);assert.equal(op.data.length/7,20034);assert.equal(op.data.byteLength+op.indices.byteLength,765264);
  origHeight=require(process.argv[3]+'/island.js');origRegions=require(process.argv[3]+'/world-regions.js');
  assert.deepEqual(i0.obstacles,origHeight.obstacles,'no new collisions');
  assert.deepEqual(r0.WORLD_MAP,origRegions.WORLD_MAP,'map exact');
}
let changed=0,markers=0,uniqueMarkers=0,baseRefs=0,maxCrest=0;
for(const [i,s] of spans.entries()){
  const b=view(rendered,s),a=old?view(old,s):null,wood=woodland.has(i);
  if(!wood&&a)assert(same(a,b),'all unaffected horizon spans byte-exact '+i);
  if(wood){
    assert.equal(s.count,1932);
    changed++;
    if(a){
      // First complete strip and each shared shoreline vertex in
      // the adjoining strip remain exact (252 referenced vertices).
      assert(same(a.subarray(0,168*7),b.subarray(0,168*7)),'original shoreline strip unchanged');
      for(let j=168;j<336;j+=6)for(const k of [0,1,5])assert(same(a.subarray((j+k)*7,(j+k+1)*7),b.subarray((j+k)*7,(j+k+1)*7)),'shared coastal vertex unchanged');
      const A=staticBounds(a),B=staticBounds(b);
      for(const k of [0,2]){assert.equal(A.min[k],B.min[k]);assert.equal(A.max[k],B.max[k]);}
      const dy=B.max[1]-A.max[1];assert(dy>.45&&dy<2.30,'distinct rounded crown elevation');maxCrest=Math.max(maxCrest,dy);
      baseRefs+=252;
    }
  }
  const weights=new Set();
  for(let j=0;j<b.length;j+=21){
    for(let k=0;k<21;k+=7){
      const p=j+k,w=b[p+6];
      assert(b.subarray(p,p+7).every(Number.isFinite));
      for(let f=3;f<6;f++)assert(b[p+f]>=0&&b[p+f]<=1);
      assert(w<=0&&w>=-1,'no horizon wind motion');
      if(w<0){
        assert(wood&&p>=252*7&&p<(28*17)*3*7,'marker confined to nine upper meshes, not beach, trees or clouds');
        markers++;weights.add(w);
      }
    }
    const x=[b[j+7]-b[j],b[j+8]-b[j+1],b[j+9]-b[j+2]],y=[b[j+14]-b[j],b[j+15]-b[j+1],b[j+16]-b[j+2]];
    assert(Math.hypot(x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0])>1e-8,'nondegenerate horizon triangle');
  }
  if(wood){assert(weights.size>45);uniqueMarkers+=weights.size;} else assert.equal(weights.size,0);
}
assert.equal(changed,9);assert.equal(markers,7560);
if(old){
  assert.equal(baseRefs,2268);
  let samples=0;
  for(let x=-90;x<=73;x+=.5)for(let z=-68;z<=69;z+=.5){
    assert.equal(i0.height(x,z),origHeight.height(x,z),'entire playable height lattice exact');
    for(const zone of ['mainland','islet'])assert.equal(r0.worldContains(zone,x,z),origRegions.worldContains(zone,x,z));
    samples++;
  }
  console.log(samples+' exact world samples, '+baseRefs+' exact shoreline refs, max crest change '+maxCrest.toFixed(2)+'m');
}
console.log('PASS nine wooded headlands, '+markers+' near-only material marker refs, '+uniqueMarkers+' blended weights, 54 untouched spans, packed 737040 bytes');
