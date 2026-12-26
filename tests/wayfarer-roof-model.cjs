const assert=require('node:assert/strict');
const {Mesh}=require(process.argv[2]+'/mesh.js');
const {appendBlenderWayfarerRoof}=require(process.argv[2]+'/models/wayfarerRoof.js');
const {wayfarerShelterMesh}=require(process.argv[2]+'/scenery.js');
const {height,wayfarerShelter:c,wayfarerPosts,wayfarerBenches,wayfarerObstacles,obstacles}=require(process.argv[2]+'/island.js');
const m=new Mesh();appendBlenderWayfarerRoof(m,0,0,0);const roof=m.finish();
assert.equal(roof.length/21,656);assert.equal(wayfarerShelterMesh().finish().length/21,1764);
const axes=[[],[],[]];
for(let i=0;i<roof.length;i+=7)for(let k=0;k<3;k++)axes[k].push(roof[i+k]);
assert(Math.abs(Math.max(...axes[0])-2.24)<.00001&&Math.abs(Math.min(...axes[0])+2.24)<.00001);
assert(Math.abs(Math.max(...axes[2])-1.78)<.00001&&Math.abs(Math.min(...axes[2])+1.78)<.00001);
assert(Math.min(...axes[1])>=0&&Math.max(...axes[1])<=1.1141);
for(let i=0;i<roof.length;i+=21){
  const u=[0,1,2].map(k=>roof[i+7+k]-roof[i+k]), v=[0,1,2].map(k=>roof[i+14+k]-roof[i+k]);
  assert(Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])>1e-10);
}
assert.deepEqual(c,{x:-2.75,z:35.5,rx:2.08,rz:1.55});
assert(wayfarerPosts.every(p=>obstacles.includes(p))&&wayfarerBenches.length===2);
assert(wayfarerObstacles.every(p=>obstacles.includes(p)));
const base=Math.max(...wayfarerPosts.map(([x,z])=>height(x,z)))+2.55;
const actual=new Mesh();appendBlenderWayfarerRoof(actual,c.x,base,c.z);
const all=wayfarerShelterMesh().finish(),a=actual.finish();
// Verify the placed geometry is in the existing static shelter buffer
// and is identical to independently transformed local triangles.
const index=all.findIndex((v,i)=>i%21===0&&v===a[0]&&all[i+1]===a[1]&&all[i+2]===a[2]&&all[i+3]===a[3]&&all[i+4]===a[4]&&all[i+5]===a[5]);
assert(index>=0);assert.deepEqual([...all.subarray(index,index+a.length)],[...a]);
console.log('PASS: Blender roof matching clearance and extent, no degenerate triangles, inherited shelter collision/base and static batch');
