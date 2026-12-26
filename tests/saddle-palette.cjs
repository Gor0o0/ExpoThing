const assert=require('node:assert/strict');
const {Buffer}=require('node:buffer');
const S=require(process.argv[2]+'/scenery.js'),A=require(process.argv[2]+'/island.js'),{indexStaticTriangles}=require(process.argv[2]+'/static-visibility.js');
const t=S.terrain().finish(),tiles=S.meadow(),village=S.village();
const equal=(a,b)=>a.length===b.length&&Buffer.from(a.buffer,a.byteOffset,a.byteLength).equals(Buffer.from(b.buffer,b.byteOffset,b.byteLength));
assert.equal(t.length/7,186654);assert.equal(tiles.reduce((n,t)=>n+t.mesh.finish().length/7,0),240495);assert.equal(village.mesh.finish().length/7,184500);assert.equal(S.saddleMeadowScenery().finish().length/7,96);
const packed=indexStaticTriangles(t);assert(packed&&packed.indices.length===186654&&packed.data.length/7===36392);
const old=process.argv[3]?require(process.argv[3]+'/scenery.js'):undefined;
let terrainColors=0,grassRefs=0,grassTiles=0,maxMove=0;
if(old){
 const d=old.terrain().finish();assert.equal(t.length,d.length);
 for(let i=0;i<t.length;i+=7){assert(t[i]===d[i]&&t[i+1]===d[i+1]&&t[i+2]===d[i+2]&&t[i+6]===d[i+6],'terrain geometry/wind');
  if(!equal(t.subarray(i+3,i+6),d.subarray(i+3,i+6))){terrainColors++;assert(A.highlandSaddleLift(t[i],t[i+2])>0,'unaffected terrain color');}}
 assert(terrainColors>400);
 const previous=old.meadow();for(let j=0;j<tiles.length;j++){
  const a=previous[j].mesh.finish(),b=tiles[j].mesh.finish();assert.equal(a.length,b.length);let local=0;
  for(let i=0;i<a.length;i+=7){if(equal(a.subarray(i,i+7),b.subarray(i,i+7)))continue;
   local++;assert([a,b].every(d=>d[i]>-29.1&&d[i]<-16.2&&d[i+2]>-17.95&&d[i+2]<-7.05),'unaffected grass changed');
   maxMove=Math.max(maxMove,Math.hypot(a[i]-b[i],a[i+2]-b[i+2]));assert(maxMove<1.1,'localized foliage composition');}
  if(local){grassRefs+=local;grassTiles++;}
 }
 assert(grassRefs>300&&grassTiles<=4);assert(equal(village.mesh.finish(),old.village().mesh.finish()));
 assert(equal(S.springWaterMesh().finish(),old.springWaterMesh().finish()));assert(equal(S.cascadeWaterMesh().finish(),old.cascadeWaterMesh().finish()));
}
const surface=(x,z)=>{let ix=Math.floor((x+55)/.625),iz=Math.floor((z+55)/.625),a=ix*.625-55,b=iz*.625-55,u=(x-a)/.625,v=(z-b)/.625;const h00=A.height(a,b),h10=A.height(a+.625,b),h01=A.height(a,b+.625),h11=A.height(a+.625,b+.625);return u>=v?h00*(1-u)+h10*(u-v)+h11*v:h00*(1-v)+h01*(v-u)+h11*u;};
let rooted=0,tips=0;
for(const tile of tiles){const d=tile.mesh.finish();assert(d.every(Number.isFinite));for(let i=0;i<d.length;i+=7){const x=d[i],y=d[i+1],z=d[i+2];if(A.highlandSaddleLift(x,z)<=0)continue;for(let k=3;k<6;k++)assert(d[i+k]>=0&&d[i+k]<=1);if(d[i+6]===Math.fround(.09)){assert(y>surface(x,z)+.06,'grass tips clear actual terrain');tips++;}else if(Math.abs(y-surface(x,z)+.025)<.0001)rooted++;}}
assert(rooted>150&&tips>70);
console.log('PASS highland saddle terrain colors '+terrainColors+', grass refs '+grassRefs+' in '+grassTiles+' tiles, max horizontal move '+maxMove.toFixed(3)+', '+rooted+' terrain-fit roots and '+tips+' clear tips; exact mesh budgets and unchanged routes/solid geometry');
