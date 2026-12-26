const assert=require('node:assert/strict');
const path=process.argv[2],oldPath=process.argv[3],A=require(path+'/island.js'),S=require(path+'/scenery.js'),T=require(path+'/travel.js'),M=require(path+'/exploration-map.js'),{Game}=require(path+'/play.js');
const O=oldPath?require(oldPath+'/island.js'):null,OS=oldPath?require(oldPath+'/scenery.js'):null;
const equalTyped=(a,b,label)=>{assert.equal(a.length,b.length,label+' length');for(let i=0;i<a.length;i++)if(a[i]!==b[i])assert.fail(label+' diff '+i+' '+a[i]+' '+b[i]);};
let changed=0,maxLift=0,lattice=0;
if(O){
 for(let x=63.5;x<68;x+=.125)for(let z=-49;z<-44;z+=.125){
  const y=A.height(x,z),old=O.height(x,z);
  assert.equal(A.northTerraceDry(x,z),O.northTerraceDry(x,z),'dry coastline changed');
  if(y!==old){assert(x>64.2&&z<-45.05&&old>.78);assert(y>=old);changed++;maxLift=Math.max(maxLift,y-old);}
 }
 assert(changed>=200&&maxLift>1.0&&maxLift<1.6);
 for(const p of [...A.northTerraceStones,...A.eastRangeTrees]){
  assert.equal(A.height(p.x,p.z),O.height(p.x,p.z));
  for(let i=0;i<32;i++){const a=i*Math.PI/16;assert.equal(A.height(p.x+Math.cos(a)*p.r,p.z+Math.sin(a)*p.r),O.height(p.x+Math.cos(a)*p.r,p.z+Math.sin(a)*p.r),'old physical stone/tree footprint unchanged');}
 }
 for(const trail of [A.northTerraceTrail,A.northTerraceLoop,A.eastRangeTrail,A.eastRangeLoop])for(let i=1;i<trail.length;i++)for(let j=0;j<=32;j++){
  const [a,b]=trail[i-1],[c,d]=trail[i],t=j/32,x=a+(c-a)*t,z=b+(d-b)*t;assert.equal(A.height(x,z),O.height(x,z),'old route unchanged');
 }
 for(const name of ['eastRangeTerrain','westValleyTerrain','northMoorTerrain'])equalTyped(S[name]().finish(),OS[name]().finish(),name);
 const full=S.terrain().finish(),fullOld=OS.terrain().finish();assert.equal(full.length,fullOld.length);
 for(let i=0;i<full.length;i+=7){for(const k of [0,2,6])assert.equal(full[i+k],fullOld[i+k]);if([1,3,4,5].some(k=>full[i+k]!==fullOld[i+k]))assert(full[i]>64.2&&full[i]<66.9&&full[i+2]<-45.05&&full[i+2]>-48.5,'overlook height/material remains local');}
 const mesh=S.northTerraceTerrain().finish(),oldMesh=OS.northTerraceTerrain().finish();assert.equal(mesh.length,oldMesh.length);
 for(let i=0;i<mesh.length;i+=7){assert.equal(mesh[i],oldMesh[i]);assert.equal(mesh[i+2],oldMesh[i+2]);assert.equal(mesh[i+6],oldMesh[i+6]);if(mesh[i+1]!==oldMesh[i+1])lattice++;}
 assert(lattice>20);
 const P=require(path+'/static-visibility.js');const a=P.indexStaticTriangles(mesh),b=P.indexStaticTriangles(oldMesh);assert.equal(a.data.length,b.data.length);assert.equal(a.indices.length,b.indices.length);
 const newScenery=S.northTerraceScenery().finish(),oldScenery=OS.northTerraceScenery().finish();assert.equal(newScenery.length,oldScenery.length);
 equalTyped(newScenery.subarray(0,A.northTerraceStones.length*273*7),oldScenery.subarray(0,A.northTerraceStones.length*273*7),'original stone formations exact');
 const before=OS.village(),after=S.village();assert.equal(before.mesh.finish().length,after.mesh.finish().length);assert.deepEqual(before.trunks,after.trunks);
 for(let i=0;i<before.crowns.length;i++)equalTyped(before.crowns[i].mesh.finish(),after.crowns[i].mesh.finish(),'original crown '+i);
 // Map coastline, travel bounds and old authored trail remain exact,
 // the overlook is a voluntary unmarked walking branch.
 const mapView=m=>m.regionMapGeometry.map(r=>({id:r.region.id,coast:r.coast,trail:r.trail,sections:r.sections}));assert(JSON.stringify(mapView(M))===JSON.stringify(mapView(require(oldPath+'/exploration-map.js'))),'map coastline and routes unchanged');
}
const p=A.northTerraceOverlookTrail;let slope=0,min=Infinity,clear=Infinity;
for(let i=1;i<p.length;i++)for(let j=0;j<=32;j++){
 const [a,b]=p[i-1],[c,d]=p[i],t=j/32,x=a+(c-a)*t,z=b+(d-b)*t,y=A.height(x,z);min=Math.min(min,y);assert(A.northTerraceDry(x,z)&&T.travelBounds('mainland',x,z));
 for(const [X,Z,r] of A.obstacles){const c=Math.hypot(X-x,Z-z)-r;clear=Math.min(clear,c);assert(c>.32);}
 if(j){let q=(j-1)/32,X=a+(c-a)*q,Z=b+(d-b)*q;slope=Math.max(slope,Math.abs(y-A.height(X,Z))/Math.hypot(x-X,z-Z));}
}
assert(slope<.80&&min>2.45&&clear>.32);
const road=[[0,16],[0,8],[0,0],[8,-8],[13,-11],[16,-11],[20,-11],[24,-14],...A.cottageTrail,...A.coveLinkTrail.slice(1,4),...A.limestoneNeedleTrail,...A.limestoneNeedleReturn.slice(1,12),...A.eastRangeTrail,...A.eastRangeLoop.slice(3,4)];
const outbound=[...road,...A.northTerraceTrail.slice(1)],back=[...A.northTerraceLoop.slice(1),...A.northTerraceTrail.slice(0,6).reverse(),...A.eastRangeLoop.slice(4),...A.eastRangeTrail.slice(0,9).reverse(),...road.slice(0,road.length-A.eastRangeTrail.length-1).reverse(),[0,20]];
function steer(g,x,z,hz,sprint){g.run=sprint;for(let i=0;i<40*hz;i++){const dx=x-g.x,dz=z-g.z,d=Math.hypot(dx,dz);if(d<.40){g.stickX=g.stickY=0;g.run=false;if(!g.air)return;}else{g.stickX=dx/d;g.stickY=dz/d;}g.update(1/hz);}assert.fail('blocked overlook '+[g.x,g.z,x,z,g.hp,g.air]);}
let count=0,minHp=5;
for(const hero of [0,1])for(const hz of [20,30,60,120])for(const sprint of [false,true]){
 const g=new Game();g.hero=hero;
 for(const pt of [...outbound,...p.slice(1)]){steer(g,...pt,hz,sprint);minHp=Math.min(minHp,g.hp);assert(g.hp>0&&!g.shoreRecoveryCount);}
 assert(Math.hypot(g.x-p.at(-1)[0],g.z-p.at(-1)[1])<.45&&g.y>2.5);
 for(const pt of [...p.slice(0,-1).reverse(),...back]){steer(g,...pt,hz,sprint);minHp=Math.min(minHp,g.hp);assert(g.hp>0&&!g.shoreRecoveryCount);}
 assert(Math.hypot(g.x,g.z-20)<.45&&g.travelCount===0);count++;
}
console.log('PASS North Terraces optional overlook: '+changed+' changed 0.125m dry samples, '+lattice+' raised lattice refs, max lift '+maxLift.toFixed(3)+', unchanged original terrain/routes/rocks/coast/map/budget; new grade '+slope.toFixed(3)+', min '+min.toFixed(3)+', clearance '+clear.toFixed(3)+', '+count+' actual full out/back trips min HP '+minHp);
