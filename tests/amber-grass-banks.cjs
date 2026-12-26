const assert=require('node:assert/strict');
const path=process.argv[2],oldPath=process.argv[3],A=require(path+'/island.js'),S=require(path+'/scenery.js');
const grove=S.westValleyParts(),d=grove.undergrowth.finish(),old=oldPath?require(oldPath+'/scenery.js').westValleyParts():null;
assert.equal(d.length/7,4311);const before=old?.undergrowth.finish();
if(old){assert.equal(before.length,d.length);assert.equal(grove.parts.length,old.parts.length);for(let i=0;i<grove.parts.length;i++){const a=old.parts[i],p=grove.parts[i];assert.deepEqual(a.trunk.finish(),p.trunk.finish());assert.deepEqual(a.crown.finish(),p.crown.finish());for(const k of ['x','y','z','s','crownY'])assert.equal(a[k],p[k]);}}
const surface=(x,z)=>{let ix=Math.floor((x+55)/.625),iz=Math.floor((z+55)/.625),a=ix*.625-55,b=iz*.625-55,u=(x-a)/.625,v=(z-b)/.625;const h00=A.height(a,b),h10=A.height(a+.625,b),h01=A.height(a,b+.625),h11=A.height(a+.625,b+.625);return u>=v?h00*(1-u)+h10*(u-v)+h11*v:h00*(1-v)+h01*(v-u)+h11*u;};
let blades=0,banks=0,wind=0,maxReach=0;
for(let i=0;i<d.length;){
 const grass=d[i+20]>0;
 if(grass){
  blades++;wind++;const x=(d[i]+d[i+7])*.5,z=(d[i+2]+d[i+9])*.5;
  if(before){assert(Math.abs(x-(before[i]+before[i+7])*.5)<1e-5);assert(Math.abs(z-(before[i+2]+before[i+9])*.5)<1e-5);}
  for(const j of [i,i+7])assert(Math.abs(d[j+1]-surface(d[j],d[j+2])+.025)<.00008);
  assert(d[i+15]>=surface(d[i+14],d[i+16])+.044);
  i+=21;
 }else{
  banks++;const B=before?before.subarray(i,i+60*7):null;
  // Old shrub's first triangle ends at its original bottom pole.
  const x=B?B[14]:(d[i]+d[i+7])*.5,z=B?B[16]:(d[i+2]+d[i+9])*.5;
  for(let k=0;k<5;k++){
   const j=i+k*12*7;
   for(const at of [j,j+7])assert(Math.abs(d[at+1]-surface(d[at],d[at+2])+.023)<.00008,'seed bank roots');
   if(B){for(let at=j;at<j+12*7;at+=7){const reach=Math.hypot(d[at]-x,d[at+2]-z);maxReach=Math.max(maxReach,reach);assert(reach<.35,'stalk escaped original scrub footprint');}}
  }
  for(let j=i;j<i+60*7;j+=7)assert.equal(d[j+6],0,'static shrub replaced without extra wind work');
  i+=60*7;
 }
}
assert.equal(blades,837);assert.equal(banks,30);assert.equal(wind,837);
for(let i=0;i<d.length;i+=21){
 assert(d.subarray(i,i+21).every(Number.isFinite));
 const u=[d[i+7]-d[i],d[i+8]-d[i+1],d[i+9]-d[i+2]],v=[d[i+14]-d[i],d[i+15]-d[i+1],d[i+16]-d[i+2]];
 assert(Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])>1e-6);
}
if(oldPath){const o=require(oldPath+'/scenery.js'),a=o.village(),b=S.village();assert.equal(a.mesh.finish().length,b.mesh.finish().length);assert.deepEqual(a.trunks,b.trunks);for(let i=0;i<a.crowns.length;i++)assert.deepEqual(a.crowns[i].mesh.finish(),b.crowns[i].mesh.finish());assert.deepEqual(o.westValleyTerrain().finish(),S.westValleyTerrain().finish());}
console.log('PASS '+blades+' seed-identical bent grass blades and '+banks+' static five-stalk seed banks; 4311 submitted refs and 837 wind vertices exact, rooted vegetation, max former scrub reach '+maxReach.toFixed(3));
