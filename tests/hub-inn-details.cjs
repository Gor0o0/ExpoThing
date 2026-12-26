const assert=require('node:assert/strict');
const {Mesh}=require(process.argv[2]+'/mesh.js');
const {appendBlenderInnLantern,appendBlenderInnSign}=require(process.argv[2]+'/models/hubInnDetails.js');
const {hubInnMesh}=require(process.argv[2]+'/scenery.js');
const {height,hubInn,hubInnPosts,hubInnObstacles,hubInnBody,hubInnBenchObstacles}=require(process.argv[2]+'/island.js');
const make=(fn,x=0,y=0,z=0)=>{const m=new Mesh();fn(m,x,y,z);return m.finish();};
const lantern=make(appendBlenderInnLantern),sign=make(appendBlenderInnSign);
assert.deepEqual([lantern.length/21,sign.length/21,hubInnMesh().finish().length/21],[104,160,1432]);
for(const [raw,expected] of [[lantern,[[-.088,-.50,-.088],[.088,0,.088]]],[sign,[[-.045,-.344,-.38],[.045,.0475,.38]]]]){
  const axes=[[],[],[]];
  for(let i=0;i<raw.length;i+=7)for(let k=0;k<3;k++)axes[k].push(raw[i+k]);
  for(let k=0;k<3;k++){assert(Math.min(...axes[k])>=expected[0][k]-.001);assert(Math.max(...axes[k])<=expected[1][k]+.001);}
  for(let i=0;i<raw.length;i+=21){
    const u=[0,1,2].map(k=>raw[i+7+k]-raw[i+k]), v=[0,1,2].map(k=>raw[i+14+k]-raw[i+k]);
    assert(Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])>1e-10);
  }
}
assert.deepEqual(hubInnObstacles,[...hubInnBody,...hubInnPosts,...hubInnBenchObstacles]);
const c=hubInn,porchTop=Math.max(...hubInnPosts.map(([x,z])=>height(x,z)))+3.16;
const actual=hubInnMesh().finish();
const expected=[...make(appendBlenderInnLantern,c.porchX+.30,porchTop+.03,c.z+1.35-1.72),...make(appendBlenderInnLantern,c.porchX+.30,porchTop+.03,c.z+1.35+1.72),...make(appendBlenderInnSign,c.porchX-.012,porchTop-.045,c.z+1.35)];
assert.deepEqual([...actual.subarray(actual.length-expected.length)],expected);
console.log('PASS: Blender inn detail bounds, no degenerate triangles, inherited attachment heights/positions/collision and static batch');
