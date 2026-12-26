const assert=require('node:assert/strict');
const {Buffer}=require('node:buffer');
const dir=process.argv[2],A=require(dir+'/island.js'),S=require(dir+'/scenery.js'),T=require(dir+'/travel.js'),R=require(dir+'/world-regions.js'),M=require(dir+'/exploration-map.js'),W=require(dir+'/custom-waypoint.js'),{Game}=require(dir+'/play.js');
const p=A.northTerraceWestShelfTrail;
const same=(a,b)=>a.length===b.length&&Buffer.from(a.buffer,a.byteOffset,a.byteLength).equals(Buffer.from(b.buffer,b.byteOffset,b.byteLength));
let min=Infinity,grade=0,clear=Infinity,edge=Infinity,length=0;
for(let i=1;i<p.length;i++){
 const [a,b]=p[i-1],[x,z]=p[i],d=Math.hypot(x-a,z-b);length+=d;let prev;
 for(let j=0;j<=64;j++){
  const t=j/64,X=a+(x-a)*t,Z=b+(z-b)*t,y=A.height(X,Z);
  min=Math.min(min,y);assert(A.northTerraceDry(X,Z)&&T.travelBounds('mainland',X,Z));
  clear=Math.min(clear,...A.obstacles.map(([x,z,r])=>Math.hypot(X-x,Z-z)-r));
  if(prev!==undefined)grade=Math.max(grade,Math.abs(y-prev)/d*64);prev=y;
  for(let k=0;k<12;k++){const a=k*Math.PI/6,px=X+.36*Math.cos(a),pz=Z+.36*Math.sin(a);
   assert(T.travelDryGround('mainland',px,pz),'full actor margin on dry shelf');edge=Math.min(edge,A.height(px,pz));
  }
 }
}
assert(length>11&&length<16&&min>3&&grade<.32&&clear>.60&&edge>1.2);
assert.equal(R.regionForPosition('mainland',57.4,-40).id,'north-terraces');
assert.deepEqual(W.customWaypointAt(57.4,-40,false),{x:57.4,z:-40,zone:'mainland'});
const geom=M.regionMapGeometry.find(r=>r.region.id==='north-terraces');
assert.equal(geom.region.trails.at(-1),p);
assert(geom.trail.includes('M'+M.mapX(p[0][0])+','+M.mapY(p[0][1])));
const mesh=S.northTerraceScenery().finish(),terrain=S.terrain().finish();
const I=require(dir+'/static-visibility.js');
assert.equal(terrain.length/7,186654);assert.equal(I.indexStaticTriangles(terrain).data.length/7,36392);
assert.equal(mesh.length/7,2037);
const floor=(x,z)=>{const a=Math.floor((x+55)/.625)*.625-55,b=Math.floor((z+55)/.625)*.625-55,u=(x-a)/.625,v=(z-b)/.625,h00=A.height(a,b),h10=A.height(a+.625,b),h01=A.height(a,b+.625),h11=A.height(a+.625,b+.625);return u>=v?h00*(1-u)+h10*(u-v)+h11*v:h00*(1-v)+h01*(v-u)+h11*u;};
let minStone=Infinity;
for(const i of A.northTerraceStones.keys()){
 const first=i*273*7,last=(i+1)*273*7;let cap=-Infinity;
 for(let k=first;k<last;k+=7)cap=Math.max(cap,mesh[k+1]-floor(mesh[k],mesh[k+2]));
 minStone=Math.min(minStone,cap);assert(cap>1.0,'original standing stone remains visible');
 for(let k=0;k<7;k++)for(const v of [0,1,5]){
  const j=(i*273+k*6+v)*7,x=mesh[j],z=mesh[j+2];
  assert(mesh[j+1]<=floor(x,z)+1e-4,'original stone remains founded in raised ground');
 }
}
let changes=0,newDry=0,maxLift=0,lattice=0;
if(process.argv[3]){
 const O=require(process.argv[3]+'/island.js'),OS=require(process.argv[3]+'/scenery.js'),OM=require(process.argv[3]+'/exploration-map.js');
 assert.deepEqual(A.obstacles,O.obstacles);assert.deepEqual(A.houses,O.houses);assert.deepEqual(A.crystalPositions,O.crystalPositions);
 assert.deepEqual(require(dir+'/currency.js').coinPositions,require(process.argv[3]+'/currency.js').coinPositions);
 for(const trail of [A.northTerraceTrail,A.northTerraceLoop,A.eastRangeTrail,A.eastRangeLoop,A.northTerraceOverlookTrail])for(let i=1;i<trail.length;i++)for(let j=0;j<=64;j++){
  const [a,b]=trail[i-1],[x,z]=trail[i],t=j/64,X=a+(x-a)*t,Z=b+(z-b)*t;
  assert.equal(A.height(X,Z),O.height(X,Z),'old trail elevations exact');
 }
 for(const p of [...A.northTerraceStones,...A.eastRangeTrees]){
  assert.equal(A.height(p.x,p.z),O.height(p.x,p.z));
  for(let i=0;i<32;i++){const a=i*Math.PI/16,x=p.x+Math.cos(a)*p.r,z=p.z+Math.sin(a)*p.r;assert.equal(A.height(x,z),O.height(x,z),'old footprint analytic height exact');}
 }
 // No height change outside the compact guarded region; never raise
 // the original deeper ocean below −0.48m or cross geographic bounds.
 for(let x=54;x<=63.25;x+=.125)for(let z=-45;z<=-33;z+=.125){
  const y=A.height(x,z),old=O.height(x,z);assert(y>=old);
  if(y!==old){assert(A.northTerraceBounds(x,z)&&old>-.48&&A.northTerraceWestShelfProfile(x,z));changes++;if(old<=.75&&y>.75)newDry++;maxLift=Math.max(maxLift,y-old);}
 }
 assert.equal(changes,1678);assert.equal(newDry,402);assert(maxLift>3.7&&maxLift<3.8);
 for(let x=-90;x<=73;x+=.625)for(let z=-68;z<=69;z+=.625)if(!A.northTerraceWestShelfProfile(x,z))assert.equal(A.height(x,z),O.height(x,z),'world outside local shelf exact');
 const prior=OS.terrain().finish();assert.equal(terrain.length,prior.length);
 for(let i=0;i<terrain.length;i+=7){
  for(const k of [0,2,6])assert.equal(terrain[i+k],prior[i+k]);
  if(terrain[i+1]!==prior[i+1]){assert(A.northTerraceWestShelfProfile(terrain[i],terrain[i+2]));lattice++;}
  if(!same(terrain.subarray(i,i+7),prior.subarray(i,i+7)))assert(terrain[i]>54.6&&terrain[i]<63.8&&terrain[i+2]>-45.5&&terrain[i+2]<-33.0,'terrain color change local incl neighboring relief');
 }
 assert.equal(lattice,384);
 const priorMesh=OS.northTerraceScenery().finish();
 assert(same(mesh.subarray(0,6*273*7),priorMesh.subarray(0,6*273*7)),'all six original stone models byte-exact');
 const oldTown=OS.village(),newTown=S.village();assert.equal(oldTown.mesh.finish().length/7,184539);assert.equal(newTown.mesh.finish().length/7,184500);assert.deepEqual(oldTown.trunks,newTown.trunks);
 for(let i=0;i<oldTown.crowns.length;i++)assert(same(oldTown.crowns[i].mesh.finish(),newTown.crowns[i].mesh.finish()),'original crown unchanged');
 const oldTownData=oldTown.mesh.finish(),newTownData=newTown.mesh.finish();
 const buf=d=>Buffer.from(d.buffer,d.byteOffset,d.byteLength),start=buf(oldTownData).indexOf(buf(priorMesh))/4;
 assert(start>=0&&start%7===0);
 let raisedEntranceGrass=0;
 for(let i=0;i<newTownData.length;i+=7){
  if(i>=start&&i<start+mesh.length)continue;
  const j=i<start?i:i+priorMesh.length-mesh.length;
  if(same(newTownData.subarray(i,i+7),oldTownData.subarray(j,j+7)))continue;
  // Six existing East Range grass tufts on the same connection also
  // follow the actual new terrain at the shared north boundary.
  for(const k of [0,2,3,4,5,6])assert.equal(newTownData[i+k],oldTownData[j+k]);
  assert(newTownData[i]>59&&newTownData[i]<62&&newTownData[i+2]>-36&&newTownData[i+2]<-33.7);
  assert(newTownData[i+1]>oldTownData[j+1]);raisedEntranceGrass++;
 }
 assert.equal(raisedEntranceGrass,36,'all other static scenery exact');
 const g0=OS.meadow(),g1=S.meadow();for(let i=0;i<g0.length;i++)assert(same(g0[i].mesh.finish(),g1[i].mesh.finish()),'mainland meadow mesh exact');
 for(const g of M.regionMapGeometry){
  const before=OM.regionMapGeometry.find(r=>r.region.id===g.region.id);
  if(g.region.id==='north-terraces'){assert.notEqual(g.trail,before.trail);assert(g.trail.startsWith(before.trail));assert.notEqual(g.coast,before.coast);}
  else if(g.region.id==='east-range'){assert.equal(g.trail,before.trail);assert.notEqual(g.coast,before.coast);}
  else {assert.equal(g.trail,before.trail);assert.equal(g.coast,before.coast);}
 }
}
const road=[[0,16],[0,8],[0,0],[8,-8],[13,-11],[16,-11],[20,-11],[24,-14],...A.cottageTrail,...A.coveLinkTrail.slice(1,4),...A.limestoneNeedleTrail,...A.limestoneNeedleReturn.slice(1,12),...A.eastRangeTrail,...A.eastRangeLoop.slice(3,4)];
const outbound=[...road,...A.northTerraceTrail.slice(1,3),...p.slice(1)];
const back=[...A.northTerraceLoop.slice(5),...A.northTerraceTrail.slice(0,6).reverse(),...A.eastRangeLoop.slice(4),...A.eastRangeTrail.slice(0,9).reverse(),...road.slice(0,road.length-A.eastRangeTrail.length-1).reverse(),[0,20]];
function steer(g,x,z,hz,sprint){
 g.run=sprint;
 for(let i=0;i<40*hz;i++){const dx=x-g.x,dz=z-g.z,d=Math.hypot(dx,dz);if(d<.30){g.stickX=g.stickY=0;g.run=false;if(!g.air)return;}else{g.stickX=dx/d;g.stickY=dz/d;}g.update(1/hz);}
 assert.fail('blocked west shelf '+[g.x,g.y,g.z,x,z,g.hp,g.air,hz,sprint]);
}
let count=0;
for(const hero of [0,1])for(const hz of [20,30,60,120])for(const sprint of [false,true]){
 const g=new Game();g.hero=hero;
 for(const pt of outbound){steer(g,...pt,hz,sprint);assert(g.hp===5&&!g.shoreRecoveryCount);}
 assert(Math.hypot(g.x-58,g.z+44.1)<.35&&g.y>4.0);
 for(const pt of back){steer(g,...pt,hz,sprint);assert(g.hp===5&&!g.shoreRecoveryCount);}
 assert(Math.hypot(g.x,g.z-20)<.35&&g.travelZone==='mainland'&&g.travelCount===0);count++;
}
console.log('PASS west shelf: '+length.toFixed(2)+'m alternate path, grade '+grade.toFixed(3)+', dry actor edge '+edge.toFixed(3)+', clearance '+clear.toFixed(3)+', original stone visible '+minStone.toFixed(3)+', '+count+' actual complete loop trips HP5/recovery0; '+changes+' local samples / '+newDry+' dry sites / '+lattice+' raised lattice refs');
