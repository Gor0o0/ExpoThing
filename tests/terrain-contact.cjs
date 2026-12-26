const assert=require('node:assert/strict');
const {obstacles}=require(process.argv[2]+'/island.js');
const {bakeTerrainContact,sampleTerrainContact}=require(process.argv[2]+'/terrain-contact.js');
const {terrain,meadow,village}=require(process.argv[2]+'/scenery.js');
const {staticBounds,partitionStaticTriangles}=require(process.argv[2]+'/static-visibility.js');
const field=bakeTerrainContact(obstacles);
assert.equal(field.length,177*177);assert(field.every(v=>Number.isFinite(v)&&v>=0&&v<=1));
assert.deepEqual(field,bakeTerrainContact(obstacles),'no RNG/shadow drift');
assert.equal(sampleTerrainContact(field,66,66),0);
const one=bakeTerrainContact([[0,0,.7]]),dupe=bakeTerrainContact([[0,0,.7],[0,0,.7]]);
assert.deepEqual(one,dupe,'overlap capped by maximum');assert(sampleTerrainContact(one,0,0)>.65);assert.equal(sampleTerrainContact(one,3,3),0);
assert(sampleTerrainContact(one,.63,0)>sampleTerrainContact(one,1.3,0));
const t=terrain().finish();let ground=0,roots=0;
for(let i=0;i<t.length;i+=7)if(t[i+6]<0){
  const x=t[i],z=t[i+2],X=Math.round((x+55)/.625),Z=Math.round((z+55)/.625);
  assert(Math.abs(X*.625-55-x)<1e-5&&Math.abs(Z*.625-55-z)<1e-5,'negative encoding limited to actual terrain');
  assert(Math.abs(t[i+6]+field[Z*177+X])<1e-6);ground++;
}
assert(ground>1000&&staticBounds(t).maxWind===0);
const grass=meadow();for(const tile of grass){const d=tile.mesh.finish();for(let i=0;i<d.length;i+=21){
  if(d[i+6]<0||d[i+13]<0){
    assert(Math.abs(d[i+20]-.09)<1e-6,'contact only on static grass roots, not moving tip');
    for(const j of [i,i+7]){assert(Math.abs(d[j+6]+sampleTerrainContact(field,d[j],d[j+2]))<.0001);if(d[j+6]<0)roots++;}
  }
}}
assert(roots>1000);
if(process.argv[3]){
  const old=require(process.argv[3]+'/scenery.js');
  const exact=(a,b)=>{assert.equal(a.length,b.length);for(let i=0;i<a.length;i+=7){for(let j=0;j<6;j++)assert.equal(a[i+j],b[i+j]);if(a[i+6]!==b[i+6]){assert.equal(a[i+6],0);assert(b[i+6]<0);}}assert.deepEqual(staticBounds(a),staticBounds(b));};
  const prior=old.terrain().finish();exact(prior,t);assert.deepEqual(partitionStaticTriangles(prior).ranges,partitionStaticTriangles(t).ranges);
  const priorGrass=old.meadow();for(let i=0;i<grass.length;i++)exact(priorGrass[i].mesh.finish(),grass[i].mesh.finish());
  assert.deepEqual(old.village().mesh.finish(),village().mesh.finish());
}
console.log(`PASS: ${ground} ground and ${roots} grass-root contacts, exact lattice and same wind/culling bounds`);
