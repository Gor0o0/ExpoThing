const assert=require('node:assert/strict');
const {Mesh}=require(process.argv[2]+'/mesh.js');
const {appendBlenderTrailSign}=require(process.argv[2]+'/models/windTrailSign.js');
const {windTrailSigns}=require(process.argv[2]+'/scenery.js');
const {height,trailSigns,signObstacles}=require(process.argv[2]+'/island.js');
const local=new Mesh();
appendBlenderTrailSign(local,0,0,0,1,0);
const raw=local.finish(),n=raw.length/7;
assert.equal(n/3,272);
const axes=[[],[],[]];
for(let i=0;i<raw.length;i+=7)for(let k=0;k<3;k++)axes[k].push(raw[i+k]);
assert(Math.abs(Math.max(...axes[0])-.66)<1e-4);
assert(Math.abs(Math.min(...axes[0])+.66*.76)<.002);
assert(Math.abs(Math.min(...axes[1])+.13)<1e-4);
assert(Math.abs(Math.max(...axes[1])-1.91)<1e-4);
assert(Math.max(...axes[2])<=.23&&Math.min(...axes[2])>=-.23);
for(let i=0;i<raw.length;i+=21){
  const u=[0,1,2].map(k=>raw[i+7+k]-raw[i+k]), v=[0,1,2].map(k=>raw[i+14+k]-raw[i+k]);
  assert(Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])>1e-10);
}
const world=windTrailSigns().finish();
assert.equal(world.length,raw.length*trailSigns.length);
assert.deepEqual(signObstacles,trailSigns.map(p=>[p.x,p.z,p.r]));
for(const [j,s] of trailSigns.entries()){
  const y=height(s.x,s.z),len=Math.hypot(s.dx,s.dz),u=s.dx/len,v=s.dz/len;
  for(let i=0;i<raw.length;i+=7){
    const base=j*raw.length+i;
    assert(Math.abs(world[base]-(s.x+u*raw[i]-v*raw[i+2]))<.00001);
    assert(Math.abs(world[base+1]-(y+raw[i+1]))<.00001);
    assert(Math.abs(world[base+2]-(s.z+v*raw[i]+u*raw[i+2]))<.00001);
  }
}
console.log('PASS: Blender sign geometry/triangles, unchanged arrow directions and sign collision/placement');
