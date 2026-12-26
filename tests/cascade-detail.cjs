const assert=require('node:assert/strict'),A=require(process.argv[2]+'/island.js'),S=require(process.argv[2]+'/scenery.js');
const data=S.cascadeScenery().finish(),water=S.cascadeWaterMesh().finish();
assert.equal(water.length/7,2784,'water tessellation stays constant');
assert(data.length/7<1300&&data.every(Number.isFinite));
const surface=(x,z)=>{let ix=Math.floor((x+55)/.625),iz=Math.floor((z+55)/.625),a=ix*.625-55,b=iz*.625-55,u=(x-a)/.625,v=(z-b)/.625;const h00=A.height(a,b),h10=A.height(a+.625,b),h01=A.height(a,b+.625),h11=A.height(a+.625,b+.625);return u>=v?h00*(1-u)+h10*(u-v)+h11*v:h00*(1-v)+h01*(v-u)+h11*u;};
// Each 7-sided bed plate is 63 vertices (two side triangles and one
// upper face per side). The 11 plates remain shallow rooted geometry.
let min=Infinity,max=0,distance=Infinity;
for(let i=0;i<11*63*7;i+=7){
 const x=data[i],y=data[i+1],z=data[i+2],h=y-surface(x,z);
 min=Math.min(min,h);max=Math.max(max,h);
 for(let j=1;j<A.cascadeViewTrail.length;j++){
  const [a,b]=A.cascadeViewTrail[j-1],[X,Z]=A.cascadeViewTrail[j],dx=X-a,dz=Z-b,t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)));
  distance=Math.min(distance,Math.hypot(x-a-t*dx,z-b-t*dz));
 }
}
assert(min<-.035&&max<.235&&max>.13,'plates grounded and shallow enough to step across');
assert(distance>.75,'no new stone protrudes onto dry viewpoint trail');
if(process.argv[3]){
 const B=require(process.argv[3]+'/island.js'),T=require(process.argv[3]+'/scenery.js');
 for(let i=0;i<281;i++)for(let j=0;j<281;j++)assert.equal(A.height(i*.4-56,j*.4-56),B.height(i*.4-56,j*.4-56));
 for(const name of ['obstacles','crystalPositions','enemySpawns','currents','lookoutPlatforms','trees','houses','mills'])assert.deepEqual(A[name],B[name]);
 const a=S.terrain().finish(),b=T.terrain().finish();assert.equal(a.length,b.length);
 for(let i=0;i<a.length;i+=7)if(a[i]<42||a[i]>49.65||a[i+2]<6.5||a[i+2]>11.2)assert(a.slice(i,i+7).every((v,k)=>v===b[i+k]));
 const oldMeadow=T.meadow();for(const [i,tile] of S.meadow().entries())assert.deepEqual(tile.mesh.finish(),oldMeadow[i].mesh.finish());
 assert(data.length/7-T.cascadeScenery().finish().length/7<=150);
}
console.log('PASS natural cascade detail: constant water tessellation, rooted plates '+min.toFixed(3)+'..'+max.toFixed(3)+'m, dry path clearance '+distance.toFixed(3)+'m, '+data.length/7+' decor vertices');
