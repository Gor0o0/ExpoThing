const assert=require('node:assert/strict');
const {village}=require(process.argv[2]+'/scenery.js');
const {trees,obstacles,height}=require(process.argv[2]+'/island.js');
const {mesh,trunks,crowns}=village();
const data=mesh.finish();let total=0;
for(const [i,[x,z,s]] of trees.entries()){
  const t=trunks[i];
  assert.deepEqual([t.x,t.z,t.s],trees[i]);
  assert.deepEqual(obstacles[i],[x,z,.35*s]);
  assert.equal(t.first,total);total+=t.count;
  assert.equal(t.count,522,'connected trunk/branch budget');
  assert.deepEqual([crowns[i].x,crowns[i].z,crowns[i].s],[x,z,s]);
  const d=data.subarray(t.first*7,(t.first+t.count)*7);
  assert(d.every(Number.isFinite));
  // 4 connected shaft bands, 8 segments. The first band seats every
  // root point below the actual terrain and keeps a fluted base within
  // the old radius; every collar edge follows local slope.
  for(let k=0;k<8;k++){
    const a=k*42;
    for(const j of [0,7,35]){
      assert(Math.hypot(d[a+j]-x,d[a+j+2]-z)<=.411*s);
      assert(d[a+j+1]<=height(d[a+j],d[a+j+2])-.3199);
    }
    for(const j of [14,21,28]){
      assert(Math.hypot(d[a+j]-x,d[a+j+2]-z)<=.415*s);
      assert(Math.abs(d[a+j+1]-height(d[a+j],d[a+j+2])-.10*s)<1e-4);
    }
  }
  for(let j=0;j<d.length;j+=21){
    const u=[0,1,2].map(k=>d[j+7+k]-d[j+k]),v=[0,1,2].map(k=>d[j+14+k]-d[j+k]);
    assert(Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])>1e-8,'nondegenerate connected shaft/branch triangles');
  }
}
assert.equal(total,trees.length*522);
console.log(`PASS: ${trees.length} rooted fluted trunks, branch/crown placement and original collision/fade ranges, ${total} vertices`);
