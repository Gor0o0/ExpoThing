const assert=require('node:assert/strict');
const {Buffer}=require('node:buffer');
const dir=process.argv[2],S=require(dir+'/scenery.js'),A=require(dir+'/island.js'),{indexStaticTriangles}=require(dir+'/static-visibility.js');
const old=process.argv[3]?require(process.argv[3]+'/scenery.js'):null;
const eq=(a,b)=>a.length===b.length&&Buffer.from(a.buffer,a.byteOffset,a.byteLength).equals(Buffer.from(b.buffer,b.byteOffset,b.byteLength));
const local=(x,z)=>x>-22.2&&x<-9.2&&z>33.8&&z<43.5;
const floor=(x,z)=>{
 const gx=(x+55)/.625,gz=(z+55)/.625,i=Math.floor(gx),j=Math.floor(gz),u=gx-i,v=gz-j;
 const a=A.height(i*.625-55,j*.625-55),b=A.height((i+1)*.625-55,j*.625-55),c=A.height(i*.625-55,(j+1)*.625-55),d=A.height((i+1)*.625-55,(j+1)*.625-55);
 return u>=v?a*(1-u)+b*(u-v)+d*v:a*(1-v)+c*(v-u)+d*u;
};
const flowers=S.flowerHollowScenery().finish(),oldFlowers=old?.flowerHollowScenery().finish();
assert.equal(flowers.length/7,1305);
let daisies=0,cups=0,rootCount=0,minH=Infinity,maxH=0;
for(let i=0;i<flowers.length;i+=105){
 const d=flowers.subarray(i,i+105),tip=d.subarray(14,17);
 const X=(d[0]+d[7])*.5,Z=(d[2]+d[9])*.5;
 assert(local(X,Z));
 const h=tip[1]-floor(tip[0],tip[2]);minH=Math.min(minH,h);maxH=Math.max(maxH,h);
 assert(h>.25&&h<.75,'recognizable knee-high stem');
 const root=(k)=>{assert(Math.abs(d[k+1]-floor(d[k],d[k+2])+.025)<1e-4);rootCount++;};
 root(0);root(7);
 const cup=!d.subarray(21,24).every((v,k)=>v===tip[k]);
 if(cup){root(21);root(28);cups++;}else daisies++;
 for(let j=cup?42:21;j<105;j+=21){
   assert(d.subarray(j,j+3).every((v,k)=>v===tip[k]),'all petals share actual stem');
   for(const k of [j+7,j+14])assert(d[k+1]>=floor(d[k],d[k+2])+.054,'petal clear of support');
   assert(Math.hypot(d[j+7]-tip[0],d[j+9]-tip[2])>.10);
 }
 if(oldFlowers){
   const x=(oldFlowers[i]+oldFlowers[i+7])*.5,z=(oldFlowers[i+2]+oldFlowers[i+9])*.5;
   assert(Math.hypot(X-x,Z-z)<.020,'original flowering plant positions retained');
 }
}
assert.equal(daisies+cups,87);assert(daisies>40&&cups>20&&rootCount>214);
let maxWeight=0;
for(let x=-21.5;x<=-9.5;x+=.25)for(let z=34;z<=43;z+=.25){
 const w=S.flowerHollowBankWeight(x,z);assert(w>=0&&w<=1);maxWeight=Math.max(maxWeight,w);
 if(A.flowerHollowWeight(x,z)<=0)assert.equal(w,0);
}
assert(maxWeight>.72);
for(let i=1;i<A.flowerHollowTrail.length;i++)for(let j=0;j<=32;j++){
 const [a,b]=A.flowerHollowTrail[i-1],[x,z]=A.flowerHollowTrail[i],u=j/32,X=a+(x-a)*u,Z=b+(z-b)*u;
 assert(S.flowerHollowBankWeight(X,Z)<.04,'original trail has no raised banks');
}
const terrain=S.terrain().finish(),town=S.village().mesh.finish(),grass=S.meadow();
assert.equal(terrain.length/7,186654);assert.equal(indexStaticTriangles(terrain).data.length/7,36392);
// 232 west shelf removes exactly 39 static references; flower-bank budget stays unchanged.
assert.equal(town.length/7,184539-39);assert.equal(grass.reduce((n,t)=>n+t.mesh.finish().length/7,0),240495);
if(old){
 let material=0,plants=0,changedTiles=0,grassRefs=0;
 const prior=old.terrain().finish(),priorTown=old.village().mesh.finish(),priorGrass=old.meadow();
 const {bakeTerrainContact,sampleTerrainContact}=require(dir+'/terrain-contact.js'),occlusion=bakeTerrainContact(A.obstacles);
 assert.equal(terrain.length,prior.length);assert.equal(town.length,priorTown.length);
 for(let i=0;i<terrain.length;i+=7){
   assert(terrain.subarray(i,i+3).every((v,k)=>v===prior[i+k]));assert.equal(terrain[i+6],prior[i+6]);
   if(!eq(terrain.subarray(i,i+7),prior.subarray(i,i+7))){assert(A.flowerHollowWeight(terrain[i],terrain[i+2])>0);material++;}
 }
 for(let i=0;i<town.length;i+=7)if(!eq(town.subarray(i,i+7),priorTown.subarray(i,i+7))){
   assert(local(town[i],town[i+2])&&local(priorTown[i],priorTown[i+2]));assert.equal(town[i+6],priorTown[i+6]);plants++;
 }
 for(let j=0;j<grass.length;j++){
   const a=grass[j].mesh.finish(),b=priorGrass[j].mesh.finish();
   assert.equal(a.length,b.length);
   if(eq(a,b))continue;changedTiles++;
   for(let i=0;i<a.length;i+=7){
     if(a[i+6]>0||b[i+6]>0)assert.equal(a[i+6],b[i+6]);
     else if(a[i+6]!==b[i+6])assert(Math.abs(a[i+6]+sampleTerrainContact(occlusion,a[i],a[i+2]))<2e-6,'moved roots resample local contact shade');
     if(!eq(a.subarray(i,i+7),b.subarray(i,i+7))){assert(local(a[i],a[i+2])&&local(b[i],b[i+2]));grassRefs++;}
   }
 }
 assert.equal(material,1122);assert.equal(plants,1305);assert.equal(changedTiles,2);assert.equal(grassRefs,2483);
 console.log('Exact baseline counts; localized changed refs: '+material+' terrain / '+plants+' static blooms / '+grassRefs+' grass in two tiles; all other town/grass/terrain bytes retained.');
}
console.log('PASS '+daisies+' daisies, '+cups+' cups, '+rootCount+' rooted stem/leaf refs, height '+minH.toFixed(3)+'–'+maxH.toFixed(3)+', same 1305 refs and terrain/grass/town budgets');
