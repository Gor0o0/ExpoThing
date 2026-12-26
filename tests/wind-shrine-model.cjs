const assert=require('node:assert/strict');
const {Mesh}=require(process.argv[2]+'/mesh.js');
const {appendBlenderShrineArch,appendBlenderShrineColumn}=require(process.argv[2]+'/models/windShrine.js');
const {windShrine}=require(process.argv[2]+'/scenery.js');
const {height,mainShrine,shrinePosts,obstacles}=require(process.argv[2]+'/island.js');
const make=(fn,...args)=>{const m=new Mesh();fn(m,...args);return m.finish();};
const arch=make(appendBlenderShrineArch,0,0,0),column=make(appendBlenderShrineColumn,0,0,0,2.62,.55);
assert.deepEqual([arch.length/21,column.length/21,windShrine().finish().length/21],[664,212,1088]);
for(let i=0;i<arch.length;i+=7){
  const [x,y,z]=[arch[i],arch[i+1],arch[i+2]];
  assert(y>=-.00001&&y<=3.5301&&Math.abs(x)<=2.6201&&Math.abs(z)<=.4501);
  assert(Math.hypot(x,y)>=1.8392);
}
for(const [x,z,r] of shrinePosts){
  const ground=height(x,z),spring=Math.max(...shrinePosts.map(([X,Z])=>height(X,Z)))+2.62;
  const raw=make(appendBlenderShrineColumn,x,ground,z,spring,r);
  let min=Infinity,max=-Infinity;
  for(let i=0;i<raw.length;i+=7){
    assert(Math.hypot(raw[i]-x,raw[i+2]-z)<=r+.0008);
    min=Math.min(min,raw[i+1]);max=Math.max(max,raw[i+1]);
  }
  assert(Math.abs(min-(ground-.29))<.00001);
  assert(Math.abs(max-(spring+.10))<.00001);
}
for(const raw of [arch,column,windShrine().finish()]){
  for(let i=0;i<raw.length;i+=21){
    const u=[0,1,2].map(k=>raw[i+7+k]-raw[i+k]), v=[0,1,2].map(k=>raw[i+14+k]-raw[i+k]);
    assert(Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])>1e-10);
  }
}
assert.deepEqual(mainShrine,{x:0,z:-20,r:2.4});
assert.deepEqual(shrinePosts,[[mainShrine.x-2.23,mainShrine.z-.75,.55],[mainShrine.x+2.23,mainShrine.z-.75,.55]]);
assert(shrinePosts.every(p=>obstacles.includes(p)));
console.log('PASS: Blender shrine arch clearance, exact column collision and terrain-aware feet/capitals, no degenerate triangles');
