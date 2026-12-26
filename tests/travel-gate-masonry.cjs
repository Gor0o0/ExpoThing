const assert=require('node:assert/strict');
const path=process.argv[2],I=require(path+'/island.js'),S=require(path+'/scenery.js');
const mesh=S.travelGateMesh().finish();
assert(mesh.length/21<=1500 && mesh.every(Number.isFinite));
for(const g of [I.hubTravelGate,I.isletTravelGate]){
 const spring=Math.max(I.height(g.x-2,g.z),I.height(g.x+2,g.z),I.height(g.x,g.z))+2.15;
 const vertices=[];
 for(let i=0;i<mesh.length;i+=7)if(Math.abs(mesh[i+2]-g.z)<.251)vertices.push([mesh[i]-g.x,mesh[i+1]-spring,mesh[i+2]-g.z]);
 assert.equal(vertices.length,2064);
 for(const [x,y,z] of vertices){
  assert(Math.abs(x)<=2.251 && Math.abs(z)<=.251 && y<=1.931);
  // A true navigable opening at human height; arch and pillars do
  // not intrude upon the unchanged 1.55-radius travel trigger.
  if(y<.9)assert(Math.abs(x)>=1.55-1e-5 || y>0 && Math.hypot(x,y/.75)>=1.79-1e-5);
 }
 const shell=vertices.filter(([x,y])=>y>.15&&Math.hypot(x,y/.75)>=1.79-1e-5&&Math.hypot(x,y/.75)<=2.24+1e-5);
 for(const z of [-.19,-.174,-.135,.135,.174,.19])assert(shell.some(v=>Math.abs(v[2]-z)<1e-5),'shell bevel/inlay depth '+z);
 assert(I.travelGatePosts.filter(p=>Math.abs(p[1]-g.z)<.001).every(([x,z,r])=>Math.abs(Math.abs(x-g.x)-2)<.001&&r===.25));
}
console.log('PASS: both carved gate shells within old footprint, clear gameplay-height opening, actual bevel/recess depths, collision posts unchanged, triangle budget');
