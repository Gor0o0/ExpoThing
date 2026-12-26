const assert=require('node:assert/strict'),A=require(process.argv[2]+'/scenery.js'),P=require(process.argv[2]+'/static-visibility.js'),B=process.argv[3]?require(process.argv[3]+'/scenery.js'):null;
const old=B?.forestParts(),now=A.forestParts();let changed=0,refs=0,packed=0;
for(let i=0;i<now.parts.length;i++){
 const a=old?.parts[i],b=now.parts[i],y=b.crown.finish(),x=a?.crown.finish()??y;
 assert.equal(x.length,y.length);assert.equal(x.length/7,864);
 assert(y.every(Number.isFinite));assert(y.every((v,j)=>j%7<3||(j%7===6?v===0:v>=0&&v<=1)));
 if(a)assert.deepEqual(a.trunk.finish(),b.trunk.finish());
 for(const key of ['x','y','z','s','crownY'])if(a)assert.equal(a[key],b[key]);
 const p=P.indexStaticTriangles(x),q=P.indexStaticTriangles(y);assert.equal(p.data.length,q.data.length);assert.equal(p.indices.length,q.indices.length);
 assert.equal(p.indices.length,864);assert.equal(q.data.length/7,158);
 const bo=P.staticBounds(y);assert(bo.min[1]-b.y>2.9);refs+=q.indices.length;packed+=q.data.length/7;
 for(let j=0;j<x.length;j+=7) if(x[j]!==y[j]||x[j+1]!==y[j+1]||x[j+2]!==y[j+2])changed++;
}
if(old)assert.deepEqual(old.undergrowth.finish(),now.undergrowth.finish());
assert.equal(refs,6912);assert.equal(packed,1264);if(old)assert(changed>6000);
function palette(a,b,label){
 assert.equal(a.length,b.length,label);
 let colors=0;for(let i=0;i<a.length;i+=7){
  for(const k of [0,1,2,6])if(a[i+k]!==b[i+k])throw Error(label+' geometry/wind changed at '+i);
  if(a[i+3]!==b[i+3]||a[i+4]!==b[i+4]||a[i+5]!==b[i+5]){
   assert(a[i]>=-21.6&&a[i]<=-1.6&&a[i+2]>=-38.8&&a[i+2]<=-17.4,label+' color leak '+[a[i],a[i+2]]);colors++;
  }
 }return colors;
}
const newTerrain=A.terrain().finish(),oldTerrain=B?.terrain().finish()??newTerrain,terrain=palette(oldTerrain,newTerrain,'terrain');
const newGrass=A.meadow(),oldGrass=B?.meadow()??newGrass;let grass=0;
assert.equal(oldGrass.length,newGrass.length);
for(let i=0;i<oldGrass.length;i++)grass+=palette(oldGrass[i].mesh.finish(),newGrass[i].mesh.finish(),'grass'+i);
const pn=P.indexStaticTriangles(newTerrain),po=P.indexStaticTriangles(oldTerrain);
assert.equal(pn.data.length,po.data.length);assert.equal(pn.indices.length,po.indices.length);
// The enlarged southern islet adds exactly 984 packed terrain vertices.
// The woodland crown and undergrowth checks above remain exact.
assert.equal(pn.data.length/7,36392);
if(old)assert(terrain>500&&grass>300);
console.log({changedCrownRefs:changed,crownRefs:refs,packedCrownVertices:packed,terrainColorRefs:terrain,grassColorRefs:grass,packedTerrainVertices:pn.data.length/7});
