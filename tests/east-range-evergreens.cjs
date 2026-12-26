const assert=require('node:assert/strict');
const dir=process.argv[2],A=require(dir+'/island.js'),S=require(dir+'/scenery.js'),R=require(dir+'/world-regions.js');
const triGround=(x,z)=>{const a=Math.floor((x+55)/.625)*.625-55,b=Math.floor((z+55)/.625)*.625-55,u=(x-a)/.625,v=(z-b)/.625,h00=A.height(a,b),h10=A.height(a+.625,b),h01=A.height(a,b+.625),h11=A.height(a+.625,b+.625);return u>=v?h00*(1-u)+h10*(u-v)+h11*v:h00*(1-v)+h01*(v-u)+h11*u;};
const parts=S.eastRangeTreeParts();assert.equal(parts.length,4);let minClear=Infinity,maxReach=0;
for(let k=0;k<parts.length;k++){
 const p=A.eastRangeTrees[k],trunk=parts[k].trunk.finish(),crown=parts[k].crown.finish();assert.equal(trunk.length/7,384);assert.equal(crown.length/7,504);assert(A.eastRangeDry(p.x,p.z));
 // The first complete ring of buried feet is under every terrain point.
 for(let i=0;i<42;i+=6)for(const v of [0,1,5]){const n=(i+v)*7,x=trunk[n],z=trunk[n+2];assert(trunk[n+1]<=triGround(x,z)+1e-4);}
 for(const a of [trunk,crown]){
  assert(a.every(Number.isFinite)&&a.length%21===0);
  for(let i=0;i<a.length;i+=7){const x=a[i],y=a[i+1],z=a[i+2],clear=y-triGround(x,z),r=Math.hypot(x-p.x,z-p.z);maxReach=Math.max(maxReach,r);
   if(a===crown){minClear=Math.min(minClear,clear);assert(clear>1.8,'walking headroom under uphill needle fans');}
   else if(clear>.1&&clear<1.6)assert(r<p.r+.08,'lower trunk only within original collision cylinder');
  }
  for(let i=0;i<a.length;i+=21){const b=[a[i+7]-a[i],a[i+8]-a[i+1],a[i+9]-a[i+2]],c=[a[i+14]-a[i],a[i+15]-a[i+1],a[i+16]-a[i+2]];assert(Math.hypot(b[1]*c[2]-b[2]*c[1],b[2]*c[0]-b[0]*c[2],b[0]*c[1]-b[1]*c[0])>1e-8,'non-degenerate triangle');}
 }
}
const m=S.eastRangeScenery().finish();assert.equal(m.length/7,5016);
if(process.argv[3]){
 const O=require(process.argv[3]+'/island.js'),OS=require(process.argv[3]+'/scenery.js'),OR=require(process.argv[3]+'/world-regions.js');
 for(const k of ['trees','obstacles','crystalPositions','enemySpawns','platforms','trialCheckpoints','eastRangeTrees','eastRangeTrail','eastRangeLoop','northMoorTrail'])assert.deepEqual(A[k],O[k],k);
 assert.deepEqual(R.WORLD_MAP,OR.WORLD_MAP);assert.deepEqual(require(dir+'/currency.js').coinPositions,require(process.argv[3]+'/currency.js').coinPositions);
 for(let z=-75;z<=75;z+=.5)for(let x=-92;x<=75;x+=.5)assert.equal(A.height(x,z),O.height(x,z),'all terrain heights exact');
 assert.deepEqual(S.terrain().finish(),OS.terrain().finish());assert.deepEqual(S.eastRangeTerrain().finish(),OS.eastRangeTerrain().finish());assert.deepEqual(S.northMoorHeatherBanks().finish(),OS.northMoorHeatherBanks().finish());
 const old=OS.eastRangeScenery().finish();assert.equal(m.length,old.length);assert.notDeepEqual(m.subarray(0,3552*7),old.subarray(0,3552*7));assert.deepEqual(m.subarray(3552*7),old.subarray(3552*7),'original grass seed and geometry exact');
 const mv=S.village().mesh.finish(),ov=OS.village().mesh.finish();assert.equal(mv.length,ov.length);let altered=0;
 for(let i=0;i<mv.length;i+=7){if(mv.subarray(i,i+7).some((v,j)=>v!==ov[i+j])){altered++;const x=mv[i],z=mv[i+2],xo=ov[i],zo=ov[i+2];assert(A.eastRangeTrees.some(p=>Math.hypot(x-p.x,z-p.z)<2.6&&Math.hypot(xo-p.x,zo-p.z)<2.6),'only the intended four trees change');}}
 assert(altered<=3552&&altered>3000);
}
console.log('PASS East Range four evergreens, unchanged 3552 tree + 1464 grass refs, crown headroom '+minClear.toFixed(3)+'m, crown reach '+maxReach.toFixed(3)+'m; original obstacles, heights and colors outside trees exact');
