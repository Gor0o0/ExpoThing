const assert=require('node:assert/strict'),{Buffer}=require('node:buffer');
const d=process.argv[2],A=require(d+'/island.js'),S=require(d+'/scenery.js'),P=require(d+'/static-visibility.js'),R=require(d+'/world-regions.js'),M=require(d+'/exploration-map.js'),T=require(d+'/travel.js'),W=require(d+'/custom-waypoint.js'),{Game}=require(d+'/play.js');
const old=process.argv[3]?require(process.argv[3]+'/island.js'):null,OS=process.argv[3]?require(process.argv[3]+'/scenery.js'):null;
let grade=0,clear=99,min=99,max=-99;
for(const path of [A.northMoorRiseTrail,A.northMoorRiseReturn])for(let i=1;i<path.length;i++)for(let j=0;j<=96;j++){
 const [x0,z0]=path[i-1],[x1,z1]=path[i],t=j/96,x=x0+(x1-x0)*t,z=z0+(z1-z0)*t,y=A.height(x,z);
 assert(T.travelBounds('mainland',x,z)&&T.travelDryGround('mainland',x,z)&&y>2.9);
 min=Math.min(min,y);max=Math.max(max,y);
 const c=Math.min(...A.obstacles.map(([X,Z,r])=>Math.hypot(X-x,Z-z)-r));clear=Math.min(clear,c);assert(c>.8);
 if(j){const u=(j-1)/96,a=x0+(x1-x0)*u,b=z0+(z1-z0)*u;grade=Math.max(grade,Math.abs(y-A.height(a,b))/Math.hypot(x-a,z-b));}
}
assert(grade<.60,'graded path should not be steep '+grade);
const vista=A.northMoorRiseVista;
assert(A.height(vista.x,vista.z)>6.4);assert(R.regionForPosition('mainland',vista.x,vista.z).id==='north-moor');
const pin=W.customWaypointAt(vista.x,vista.z,false);assert(pin?.zone==='mainland'&&Math.hypot(pin.x-vista.x,pin.z-vista.z)<.08);
const geo=M.regionMapGeometry.find(r=>r.region.id==='north-moor');
assert(geo.trail.includes('M'+M.mapX(A.northMoorRiseTrail[0][0])+','+M.mapY(A.northMoorRiseTrail[0][1])));assert(geo.trail.includes('L'+M.mapX(vista.x)+','+M.mapY(vista.z)));
const road=[[0,16],[0,8],[0,0],[0,-5],[0,-15],[-5,-16],[-8,-19],[-13,-22],[-17,-22],[-19,-20],[-21,-18],...A.northArchTrail];
const out=[...road,...A.northMoorTrail.slice(1,7),...A.northMoorRiseTrail.slice(1)],back=[...A.northMoorRiseReturn.slice(1),...A.northMoorTrail.slice(8),...A.northMoorReturn.slice(1),...A.northMoorTrail.slice(0,6).reverse(),...road.slice(0,-1).reverse(),[0,20]];
function steer(g,x,z,hz,sprint){g.run=sprint;
 for(let i=0;i<40*hz;i++){const dx=x-g.x,dz=z-g.z,d=Math.hypot(dx,dz);if(d<.40){g.stickX=g.stickY=0;g.run=false;if(!g.air)return;}else{g.stickX=dx/d;g.stickY=dz/d;}g.update(1/hz);}
 assert.fail('blocked rise '+[g.x,g.y,g.z,x,z,g.hp,g.air,hz]);}
let walks=0,minHp=5;
for(const hero of [0,1])for(const hz of [20,30,60,120])for(const sprint of [false,true]){
 const g=new Game();g.hero=hero;
 for(const p of out){steer(g,...p,hz,sprint);minHp=Math.min(minHp,g.hp);assert(g.hp===5&&!g.shoreRecoveryCount);}
 assert(Math.hypot(g.x-vista.x,g.z-vista.z)<.45&&g.y>6.2&&!g.air&&g.travelZone==='mainland');
 for(const p of back){steer(g,...p,hz,sprint);minHp=Math.min(minHp,g.hp);assert(g.hp===5&&!g.shoreRecoveryCount);}
 assert(Math.hypot(g.x,g.z-20)<.45&&!g.travelCount&&g.travelZone==='mainland');walks++;
}
const terrain=S.terrain().finish(),moor=S.northMoorTerrain().finish(),town=S.village().mesh.finish(),banks=S.northMoorHeatherBanks().finish(),flora=S.northMoorFlora().finish();
assert.equal(terrain.length/7,186654);assert.equal(moor.length/7,3360);assert.equal(P.indexStaticTriangles(terrain).data.length/7,36392);assert.equal(P.indexStaticTriangles(moor).data.length/7,615);
assert(town.length/7<=184833&&banks.length/7<=4575&&flora.length/7<=2112);
let heightChanges=0,colorChanges=0,terrainHeightRefs=0,maxLift=0;
if(old){
 for(const k of ['trees','houses','cottagePlots','mills','obstacles','crystalPositions','enemySpawns','travelHamlet','travelTrees','hubInn','hubInnObstacles','northArchTrail','northMoorTrail','northMoorReturn','northMoorCircle','northMoorStones','northMoorSign'])assert.deepEqual(A[k],old[k],k);
 assert.deepEqual(require(d+'/currency.js').coinPositions,require(process.argv[3]+'/currency.js').coinPositions);
 for(let x=-42;x<=-14;x+=.125)for(let z=-68.5;z<=-38;z+=.125){
   const h=A.height(x,z),v=old.height(x,z);
   assert.equal(A.northMoorBounds(x,z),old.northMoorBounds(x,z));assert.equal(A.northMoorDry(x,z),old.northMoorDry(x,z));
   if(h!==v){assert(x>-38.2&&x<-25.7&&z>-63.7&&z<-49.7);assert(old.northMoorDry(x,z));heightChanges++;maxLift=Math.max(maxLift,h-v);}
 }
 assert(heightChanges>2500&&maxLift>2.5);
 for(const path of [A.northMoorTrail,A.northMoorReturn,A.northArchTrail])for(let i=1;i<path.length;i++)for(let j=0;j<=64;j++){
   const t=j/64,x=path[i-1][0]*(1-t)+path[i][0]*t,z=path[i-1][1]*(1-t)+path[i][1]*t;
   assert.equal(A.height(x,z),old.height(x,z),'all original trail heights exact');
 }
 const ot=OS.terrain().finish();assert.equal(ot.length,terrain.length);
 for(let i=0;i<ot.length;i+=7){
   for(const k of [0,2,6])if(ot[i+k]!==terrain[i+k])throw Error('horizontal terrain coordinates/wind changed '+i);
   if(ot[i+1]!==terrain[i+1]){terrainHeightRefs++;assert(terrain[i]>-38.2&&terrain[i]<-25.7&&terrain[i+2]>-63.7&&terrain[i+2]<-49.7);}
   if(ot[i+3]!==terrain[i+3]||ot[i+4]!==terrain[i+4]||ot[i+5]!==terrain[i+5]){colorChanges++;assert(terrain[i]>-39&&terrain[i]<-25&&terrain[i+2]>-64.5&&terrain[i+2]<-49);}
 }
 assert(terrainHeightRefs>500&&colorChanges>800);
 const once=P.indexStaticTriangles(ot),twice=P.indexStaticTriangles(terrain);assert.equal(once.data.length,twice.data.length);assert.equal(once.indices.length,twice.indices.length);
 assert.deepEqual(S.northMoorStoneCircle().finish(),OS.northMoorStoneCircle().finish(),'existing stone circle exact');
 const mg=S.meadow(),om=OS.meadow();for(let i=0;i<mg.length;i++)assert.deepEqual(mg[i].mesh.finish(),om[i].mesh.finish(),'mainland grass exact');
 for(const k of ['hubInnMesh','hubInnFloor','travelHamletScenery','travelIsletTerrain','westValleyTerrain','eastRangeTerrain','northTerraceTerrain'])assert.deepEqual(S[k]().finish(),OS[k]().finish(),k);
 const oldTown=OS.village().mesh.finish();
 const outside=a=>{const out=[];for(let i=0;i<a.length;i+=21){let local=false;for(let j=0;j<3;j++){const v=i+j*7;local||=a[v]>-39&&a[v]<-25&&a[v+2]>-64.5&&a[v+2]<-49;}if(!local)for(let j=0;j<21;j++)out.push(a[i+j]);}return new Float32Array(out);};
 assert(Buffer.from(outside(town).buffer).equals(Buffer.from(outside(oldTown).buffer)),'all static geometry and RGB outside rise exact');
 const OR=require(process.argv[3]+'/world-regions.js'),OM=require(process.argv[3]+'/exploration-map.js');
 assert.deepEqual(R.WORLD_MAP,OR.WORLD_MAP);for(const r of M.regionMapGeometry){const b=OM.regionMapGeometry.find(p=>p.region.id===r.region.id);assert.equal(r.coast,b.coast);if(r.region.id!=='north-moor')assert.equal(r.trail,b.trail);else assert(r.trail.startsWith(b.trail+' '));}
}
console.log({visibleRiseMeters:A.height(vista.x,vista.z),grade,clear,min,max,walks,minHp,terrainRefs:terrain.length/7,packedTerrain:36392,townRefs:town.length/7,banksRefs:banks.length/7,floraRefs:flora.length/7,heightChanges,terrainHeightRefs,colorChanges,maxLift});
