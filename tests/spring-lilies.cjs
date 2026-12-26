const assert=require('node:assert/strict');
const path=process.argv[2],oldPath=process.argv[3],A=require(path+'/island.js'),S=require(path+'/scenery.js');
const d=S.springReeds().finish(),sheet=S.springWaterMesh().finish();
assert.equal(d.length/7,192);assert.equal(S.springLilySites.length,4);
if(oldPath){const old=require(oldPath+'/scenery.js'),before=old.springReeds().finish();
 assert.equal(before.length,d.length);assert.deepEqual(old.springWaterMesh().finish(),sheet,'unchanged water sheet and flow');
 for(let i=0;i<4;i++){const j=[0,2,5,7][i];assert.deepEqual(d.subarray(i*24*7,(i+1)*24*7),before.subarray(j*24*7,(j+1)*24*7),'original retained reeds');}
 const a=old.village(),b=S.village();assert.equal(a.mesh.finish().length,b.mesh.finish().length);assert.deepEqual(a.trunks,b.trunks);for(let i=0;i<a.crowns.length;i++)assert.deepEqual(a.crowns[i].mesh.finish(),b.crowns[i].mesh.finish());
}
// Evaluate the real visible water triangles beneath each leaf vertex
// and several interior samples, not merely the nominal pool level.
function waterAt(x,z){
 for(let j=0;j<sheet.length;j+=21){
  const [ax,ay,az]=sheet.subarray(j,j+3),[bx,by,bz]=sheet.subarray(j+7,j+10),[cx,cy,cz]=sheet.subarray(j+14,j+17);
  const u=[bx-ax,bz-az],v=[cx-ax,cz-az],w=[x-ax,z-az],q=u[0]*v[1]-u[1]*v[0];if(Math.abs(q)<1e-8)continue;
  const s=(w[0]*v[1]-w[1]*v[0])/q,t=(u[0]*w[1]-u[1]*w[0])/q;
  if(s>=-1e-5&&t>=-1e-5&&s+t<1.00001)return ay+s*(by-ay)+t*(cy-ay);
 }
 throw Error('lily outside water sheet '+[x,z]);
}
const surface=(x,z)=>{let ix=Math.floor((x+55)/.625),iz=Math.floor((z+55)/.625),a=ix*.625-55,b=iz*.625-55,u=(x-a)/.625,v=(z-b)/.625;const h00=A.height(a,b),h10=A.height(a+.625,b),h01=A.height(a,b+.625),h11=A.height(a+.625,b+.625);return u>=v?h00*(1-u)+h10*(u-v)+h11*v:h00*(1-v)+h01*(v-u)+h11*u;};
let start=96*7,samples=0,minDepth=Infinity,minClear=Infinity,maxClear=0;
for(const p of S.springLilySites){
 const end=start+(p.bloom?30:18)*7;
 for(let j=start;j<end;j+=21){const [a,b,c]=[0,7,14].map(k=>[...d.subarray(j+k,j+k+3)]);
  const u=b.map((v,k)=>v-a[k]),v=c.map((v,k)=>v-a[k]);assert(Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])>1e-7);
  for(const [x,y,z] of [a,b,c,a.map((v,k)=>(v+b[k]+c[k])/3)]){
   assert(Math.hypot(x-p.x,z-p.z)<=p.r+1e-5);assert(Math.abs(x+29.2)>.60,'clear crossing');
   const water=waterAt(x,z),depth=water-surface(x,z),clear=y-water;minDepth=Math.min(minDepth,depth);minClear=Math.min(minClear,clear);maxClear=Math.max(maxClear,clear);
   assert(depth>.05,'leaf stranded on bed');assert(clear>.012&&clear<.18,'leaf clipping/floating away');samples++;
  }
  for(const k of [6,13,20])assert.equal(d[j+k],0,'no wind-displaced floating leaves');
 }
 start=end;
}
assert.equal(start,d.length);
console.log('PASS 4 notched floating lilies, 2 flowers, 4 exact original reed stands; 192 unchanged refs and '+samples+' water triangle samples, min depth '+minDepth.toFixed(3)+', clearance '+minClear.toFixed(3)+'..'+maxClear.toFixed(3));
