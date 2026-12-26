const assert=require('node:assert/strict');
const path=process.argv[2],oldPath=process.argv[3],A=require(path+'/island.js'),S=require(path+'/scenery.js'),P=require(path+'/static-visibility.js');
const old=oldPath?require(oldPath+'/scenery.js'):null;
let dry=new Set(),cliff=new Set(),changed=0;
for(const name of ['terrain','eastRangeTerrain','northTerraceTerrain']){
 const m=S[name]().finish();assert(m.every(Number.isFinite));
 if(old){
  const before=old[name]().finish();assert.equal(m.length,before.length);
  for(let i=0;i<m.length;i+=7){
   for(const k of [0,1,2,6])assert.equal(m[i+k],before[i+k],'exact terrain positions/wind');
   if(m[i+3]!==before[i+3]||m[i+4]!==before[i+4]||m[i+5]!==before[i+5]){
    const x=m[i],y=m[i+1],z=m[i+2];assert(x>44.5&&z>-31.4,'palette escaped local eastern region');
    assert(name!=='northTerraceTerrain');changed++;
    if(y>.75)dry.add(x+','+z);
    const slope=Math.hypot((A.height(x+.625,z)-A.height(x-.625,z))/1.25,(A.height(x,z+.625)-A.height(x,z-.625))/1.25);
    if(y>.75&&slope>.65)cliff.add(x+','+z);
   }
  }
  const pa=P.indexStaticTriangles(m),pb=P.indexStaticTriangles(before);
  assert.equal(!!pa,!!pb);
  if(pa&&pb){assert.equal(pa.data.length,pb.data.length);assert.equal(pa.indices.length,pb.indices.length);}
 }
}
if(old){assert(changed>2000&&dry.size>250&&cliff.size>100,'meaningful connected area painted');
 for(const name of ['eastRangeScenery','northTerraceScenery','westValleyTerrain','northMoorTerrain'])assert.deepEqual(S[name]().finish(),old[name]().finish(),name+' unaffected');
 const a=S.meadow(),b=old.meadow();for(let i=0;i<a.length;i++)assert.deepEqual(a[i].mesh.finish(),b[i].mesh.finish());
 const aTown=S.village(),bTown=old.village();assert.deepEqual(aTown.mesh.finish(),bTown.mesh.finish());assert.deepEqual(aTown.trunks,bTown.trunks);for(let i=0;i<aTown.crowns.length;i++)assert.deepEqual(aTown.crowns[i].mesh.finish(),bTown.crowns[i].mesh.finish());
}
// The shared x=55 lattice seam must have the same colors on both sides.
const mainland=S.terrain().finish(),east=S.eastRangeTerrain().finish(),seam=new Map();
for(let i=0;i<mainland.length;i+=7)if(mainland[i]===55)seam.set(mainland[i+2],[...mainland.subarray(i+3,i+6)]);
let seams=0;
for(let i=0;i<east.length;i+=7)if(east[i]===55&&east[i+1]>.75&&east[i+2]>-31.4&&A.eastRangeBounds(55,east[i+2])){
 const k=east[i+2];if(seam.has(k)){assert.deepEqual([...east.subarray(i+3,i+6)],seam.get(k));seams++;}
}
assert(seams>15);
console.log('PASS continuous East upland palette: '+changed+' changed color refs, '+dry.size+' dry and '+cliff.size+' steep unique lattice sites, exact position/LOD/material seams and other region meshes');
