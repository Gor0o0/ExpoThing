const assert=require('node:assert/strict');
const path=process.argv[2],previous=process.argv[3],A=require(path+'/island.js'),S=require(path+'/scenery.js'),P=require(path+'/static-visibility.js');
const surface=(x,z)=>{const a=Math.floor((x+55)/.625)*.625-55,b=Math.floor((z+55)/.625)*.625-55,u=(x-a)/.625,v=(z-b)/.625,h00=A.height(a,b),h10=A.height(a+.625,b),h01=A.height(a,b+.625),h11=A.height(a+.625,b+.625);return u>=v?h00*(1-u)+h10*(u-v)+h11*v:h00*(1-v)+h01*(v-u)+h11*u;};
const mesh=S.eastCoveScenery().finish(),n=8,rings=5,refs=n*(rings-1)*6+n*3;
let packed=0,minBuried=Infinity,minRise=Infinity;
for(const [i,p] of A.eastCoveRocks.entries()){
 const d=mesh.subarray(i*refs*7,(i+1)*refs*7),indexed=P.indexStaticTriangles(d);
 assert.equal(d.length/7,refs);assert.equal(indexed.data.length/7,n*rings+1,'same positions and RGB at ring seams');
 packed+=indexed.data.length/7;
 let buried=0,high=-Infinity;const hues=new Set();
 for(let j=0;j<d.length;j+=7){
  assert(d.subarray(j,j+7).every(Number.isFinite));
  const [x,y,z]=d.subarray(j,j+3),ground=surface(x,z);
  assert(Math.hypot(x-p.x,z-p.z)<=p.r+1e-5,'stone leaves collider envelope');
  if(y<ground-.11){buried++;minBuried=Math.min(minBuried,ground-y);}
  high=Math.max(high,y);
  hues.add(d.subarray(j+3,j+6).map(x=>Math.round(x*255)).join(','));assert.equal(d[j+6],0);
 }
 assert(buried>=n);assert(high>=surface(p.x,p.z)+1.03*p.h&&high<=surface(p.x,p.z)+1.15*p.h);
 minRise=Math.min(minRise,high-surface(p.x,p.z));
 assert(hues.size>25,'limestone fracture shades and weathered moss cap');
 for(let j=0;j<d.length;j+=21){const u=[d[j+7]-d[j],d[j+8]-d[j+1],d[j+9]-d[j+2]],v=[d[j+14]-d[j],d[j+15]-d[j+1],d[j+16]-d[j+2]];assert(Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])>1e-5);}
}
assert.equal(refs*A.eastCoveRocks.length,864);assert.equal(packed,164);
if(previous){
 const old=require(previous+'/scenery.js'),base=require(previous+'/island.js'),{Buffer}=require('node:buffer');
 const same=(a,b)=>a.length===b.length&&Buffer.from(a.buffer,a.byteOffset,a.byteLength).equals(Buffer.from(b.buffer,b.byteOffset,b.byteLength));
 const before=old.eastCoveScenery().finish(),after=S.eastCoveScenery().finish();
 assert.equal(after.length,before.length);
 assert(same(before.subarray(refs*4*7),after.subarray(refs*4*7)),'original surrounding flowers and shrub geometry exact');
 assert(same(S.terrain().finish(),old.terrain().finish()),'terrain exact');
 assert.deepEqual(A.eastCoveObstacles,base.eastCoveObstacles);assert.deepEqual(A.obstacles,base.obstacles);assert.deepEqual(A.eastCoveNorthTrail,base.eastCoveNorthTrail);assert.deepEqual(A.eastCoveSouthTrail,base.eastCoveSouthTrail);
 const oldTown=old.village(),newTown=S.village();assert.deepEqual(oldTown.trunks,newTown.trunks);
 assert.equal(oldTown.mesh.finish().length,newTown.mesh.finish().length);
 for(let i=0;i<oldTown.crowns.length;i++)assert(same(oldTown.crowns[i].mesh.finish(),newTown.crowns[i].mesh.finish()));
 let a=P.indexStaticTriangles(before.subarray(0,refs*4*7)),b=P.indexStaticTriangles(after.subarray(0,refs*4*7));
 assert(b.data.length<a.data.length);
 console.log('Original rock packed vertices '+a.data.length/7+' → '+b.data.length/7+'; entire terrain, all shrubs, flowers, obstacles and trails exact.');
}
console.log('PASS four east-cove limestone formations; same 864 refs, '+packed+' packed vertices, min visible cap '+minRise.toFixed(3)+'m, foundations at least '+minBuried.toFixed(3)+'m buried, nondegenerate triangles, same collider envelope, layered weathering.');
