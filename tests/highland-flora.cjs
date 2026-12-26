const assert=require('node:assert/strict');
const path=process.argv[2],previous=process.argv[3],A=require(path+'/island.js'),S=require(path+'/scenery.js'),V=require(path+'/static-visibility.js');
const floor=(x,z)=>{const a=Math.floor((x+55)/.625)*.625-55,b=Math.floor((z+55)/.625)*.625-55,u=(x-a)/.625,v=(z-b)/.625,h00=A.height(a,b),h10=A.height(a+.625,b),h01=A.height(a,b+.625),h11=A.height(a+.625,b+.625);return u>=v?h00*(1-u)+h10*(u-v)+h11*v:h00*(1-v)+h01*(v-u)+h11*u;};
const east=S.eastRangeScenery().finish(),north=S.northTerraceScenery().finish(),terrain=S.northTerraceTerrain().finish();
assert.equal(east.length/7,5016);assert.equal(north.length/7,2037);
let blossoms=0,roots=0,seedheads=0,lowest=Infinity,highest=-Infinity;
function root(v,i){
 const x=v[i],y=v[i+1],z=v[i+2],clear=floor(x,z)-y;
 assert(clear>.020&&clear<.030,'grounded blade edge '+[x,y,z,clear]);roots++;
}
function apex(v,i){
 const x=v[i],y=v[i+1],z=v[i+2],clear=y-floor(x,z);
 lowest=Math.min(lowest,clear);highest=Math.max(highest,clear);
 assert(clear>.040&&clear<.72,'low visible meadow crest '+[x,y,z,clear]);
}
function nondegenerate(v,i){
 const a=[v[i+7]-v[i],v[i+8]-v[i+1],v[i+9]-v[i+2]],b=[v[i+14]-v[i],v[i+15]-v[i+1],v[i+16]-v[i+2]];
 assert(Math.hypot(a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])>1e-6);
}
for(let i=3552*7;i<east.length;i+=42){
 root(east,i);root(east,i+7);apex(east,i+14);
 const bloom=east[i+27]>.085; // second triangle first vertex's wind marker
 if(bloom){
  blossoms++;
  const X=(east[i+21]+east[i+28])*.5,Z=(east[i+23]+east[i+30])*.5,Y=(east[i+22]+east[i+29])*.5;
  assert(Math.hypot(X-east[i+14],Z-east[i+16])<1e-5&&Math.abs(Y-east[i+15]+.018)<1e-5,'flower anchored on its stem');
  apex(east,i+35);assert(east[i+26]>0&&east[i+40]>0);
 }else{root(east,i+21);root(east,i+28);apex(east,i+35);}
 nondegenerate(east,i);nondegenerate(east,i+21);
}
for(let i=6*273*7;i<north.length;i+=21){
 root(north,i);root(north,i+7);apex(north,i+14);nondegenerate(north,i);
 if(north[i+19]>north[i+18])seedheads++;
}
assert(blossoms>20&&blossoms<140&&seedheads>10&&roots>1000,[blossoms,seedheads,roots]);
if(previous){
 const old=require(previous+'/scenery.js'),O=require(previous+'/island.js'),OR=require(previous+'/world-regions.js');
 assert.deepEqual(east.subarray(0,3552*7),old.eastRangeScenery().finish().subarray(0,3552*7),'original four windswept trees exact');
 assert.deepEqual(north.subarray(0,6*273*7),old.northTerraceScenery().finish().subarray(0,6*273*7),'six original standing stone models exact');
 for(const k of ['trees','houses','obstacles','crystalPositions','enemySpawns','platforms','eastRangeTrees','eastRangeTrail','eastRangeLoop','northTerraceTrail','northTerraceLoop','northTerraceWestShelfTrail'])assert.deepEqual(A[k],O[k],k);
 let samples=0;for(let x=-90;x<=73;x+=.5)for(let z=-68;z<=69;z+=.5){assert.equal(A.height(x,z),O.height(x,z));for(const q of ['mainland','islet'])assert.equal(require(path+'/world-regions.js').worldContains(q,x,z),OR.worldContains(q,x,z));samples++;}
 const full=S.terrain().finish(),oldFull=old.terrain().finish();assert.equal(full.length,oldFull.length);
 let rgb=0;for(let i=0;i<full.length;i+=7){
  for(const k of [0,1,2,6])assert.equal(full[i+k],oldFull[i+k]);
  if(full.subarray(i+3,i+6).some((v,j)=>v!==oldFull[i+3+j])){
   rgb++;assert(full[i]>55.625&&full[i+2]<-38.75&&full[i+1]>.85,'palette contained to dry northern interior');
  }
 }
 assert(rgb>100);
 assert.deepEqual(S.eastRangeTerrain().finish(),old.eastRangeTerrain().finish(),'existing East Range terrain exact');
 const prior=old.northTerraceTerrain().finish();assert.equal(terrain.length,prior.length);let altered=0;
 for(let i=0;i<terrain.length;i+=7){
  for(const k of [0,1,2,6])assert.equal(terrain[i+k],prior[i+k]);
  if(terrain.subarray(i+3,i+6).some((v,j)=>v!==prior[i+3+j])){
   altered++;assert(terrain[i]>55.625&&terrain[i+2]<-38.75&&terrain[i+1]>.85,'palette contained to dry interior');
  }
 }
 assert(altered>100);
 const va=old.village(),vb=S.village();assert.deepEqual(va.trunks,vb.trunks);assert.equal(va.mesh.finish().length,vb.mesh.finish().length);
 const d=vb.mesh.finish(),o=va.mesh.finish();let changed=0;for(let i=0;i<d.length;i+=7){
  if(d.subarray(i,i+7).some((v,j)=>v!==o[i+j])){
   assert(d[i]>54.8&&d[i]<73&&d[i+2]>-54&&d[i+2]<-14,'only eastern/northern grass changes');changed++;
  }
 }
 assert(changed>500&&changed<=1464+399);
 const bins=V.orderedStaticRanges(d),packed=V.indexTownPages(d,bins);assert(packed,'town index pages remain valid');
 const maps=m=>m.regionMapGeometry.map(r=>({id:r.region.id,coast:r.coast,trail:r.trail,sections:r.sections}));
 assert.deepEqual(maps(require(path+'/exploration-map.js')),maps(require(previous+'/exploration-map.js')));
 console.log('Exact '+samples+' terrain/world mask samples, 4 trees, 6 stone models and other town refs; '+altered+' local terrain RGB refs and '+changed+' flora refs changed, routes/maps untouched.');
}
console.log('PASS '+blossoms+' attached eastern flower fans, '+seedheads+' blush seed heads and varied sedges, '+roots+' independently seated blade edges. 1464+399 grass refs preserved, apex clearance '+lowest.toFixed(3)+'–'+highest.toFixed(3)+'m.');
