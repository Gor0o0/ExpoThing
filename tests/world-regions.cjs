const assert=require('node:assert/strict');
const path=process.argv[2],R=require(path+'/world-regions.js'),A=require(path+'/island.js'),T=require(path+'/travel.js'),M=require(path+'/exploration-map.js'),V=require(path+'/map-view.js'),W=require(path+'/custom-waypoint.js'),{Game}=require(path+'/play.js');
assert.deepEqual(R.WORLD_MAP,{minX:-90,minZ:-80,extent:160});
assert.equal(V.MAP_EXTENT,160);
assert.equal(new Set(R.WORLD_REGIONS.map(r=>r.id)).size,R.WORLD_REGIONS.length);
for(const [x,z,id,zone] of [[0,20,'wind-island','mainland'],[49,-22.6,'east-range','mainland'],[64.4,-29.3,'east-range','mainland'],[-70,-17,'west-valley','mainland'],[61,-43,'north-terraces','mainland'],[-26,-58.8,'north-moor','mainland'],[61,5,'east-islet','mainland'],[0,61,'south-islet','islet']]){
 const r=R.regionForPosition(zone,x,z);assert.equal(r.id,id);assert(r.contains(x,z));
}
for(let z=-73;z<=73;z+=.5)for(let x=-73;x<=73;x+=.5){
 assert.equal(T.travelBounds('mainland',x,z),A.radius(x,z)<52||A.satelliteBounds(x,z)||A.eastRangeBounds(x,z)||A.northTerraceBounds(x,z)||A.westValleyBounds(x,z)||A.northMoorBounds(x,z));
 assert.equal(T.travelDryGround('mainland',x,z),A.radius(x,z)<46||A.satelliteDry(x,z)||A.eastRangeDry(x,z)||A.northTerraceDry(x,z)||A.westValleyDry(x,z)||A.northMoorDry(x,z));
 assert.equal(T.travelBounds('islet',x,z),A.travelIsletBounds(x,z));
 assert.equal(T.travelDryGround('islet',x,z),A.travelIsletDry(x,z));
}
for(const {region,coast,trail} of M.regionMapGeometry){
 assert(coast.length>500&&coast.endsWith('Z')&&!coast.includes('NaN'));
 const coords=[...coast.matchAll(/[ML](-?[\d.]+),(-?[\d.]+)/g),...trail.matchAll(/[ML](-?[\d.]+),(-?[\d.]+)/g)];
 assert(coords.length>20);
 for(const [,x,z] of coords){assert(+x>=0&&+x<=V.MAP_EXTENT&&+z>=0&&+z<=V.MAP_EXTENT,region.id);}
 assert(M.mapX(region.label.x)>=0&&M.mapX(region.label.x)<=V.MAP_EXTENT&&M.mapY(region.label.z)>=0&&M.mapY(region.label.z)<=V.MAP_EXTENT);
}
const future=R.worldMapEnvelope([...R.WORLD_REGIONS,{mapBounds:{minX:100,maxX:145,minZ:-80,maxZ:-50}}]);
assert.deepEqual(future,{minX:-90,minZ:-124.5,extent:237});
const futureWest=R.worldMapEnvelope([...R.WORLD_REGIONS,{mapBounds:{minX:-140,maxX:-100,minZ:-20,maxZ:20}}]);
assert.deepEqual(futureWest,{minX:-142,minZ:-106,extent:212});
const zoom=V.centerMapPlayer(V.defaultMapView(),M.mapX(64.4),M.mapY(-29.3)),box=V.mapViewBox(zoom);
assert.deepEqual(W.customWaypointFromMap(zoom,(M.mapX(64.4)-box.x)/box.span,(M.mapY(-29.3)-box.y)/box.span,false),{x:64.4,z:-29.3,zone:'mainland'});
function steer(g,x,z,hz){
 for(let i=0;i<40*hz;i++){const dx=x-g.x,dz=z-g.z,d=Math.hypot(dx,dz);if(d<.40){g.stickX=g.stickY=0;g.run=false;if(!g.air)return;}else{g.stickX=dx/d;g.stickY=dz/d;}g.update(1/hz);}
 assert.fail('blocked: '+[g.x,g.z,x,z]);
}
const road=[[0,16],[0,8],[0,0],[8,-8],[13,-11],[16,-11],[20,-11],[24,-14],...A.cottageTrail,...A.coveLinkTrail.slice(1,4),...A.limestoneNeedleTrail,...A.limestoneNeedleReturn.slice(1,12)];
let routes=0;
for(const hero of [0,1])for(const hz of [20,30,60,120]){
 const g=new Game();g.hero=hero;
 const initial=[g.collected,g.mainComplete,g.travelCount,g.travelZone];
 for(const p of [...road,...A.eastRangeTrail])steer(g,...p,hz);
 assert.equal(R.regionForPosition(g.travelZone,g.x,g.z).id,'east-range');
 assert(g.hp>0&&!g.shoreRecoveryCount&&g.travelCount===0&&g.travelZone==='mainland');
 for(const p of [...A.eastRangeLoop.slice(3),...A.eastRangeTrail.slice(0,9).reverse(),...road.slice().reverse(),[0,20]])steer(g,...p,hz);
 assert.equal(R.regionForPosition(g.travelZone,g.x,g.z).id,'wind-island');
 assert(g.hp>0&&!g.shoreRecoveryCount&&g.travelCount===0&&g.travelZone==='mainland');
 assert.equal(g.mainComplete,initial[1]);assert.equal(g.travelCount,initial[2]);routes++;
}
if(process.argv[3]){
 const O=require(process.argv[3]+'/exploration-map.js');
 const points=(m,k)=>[...m[k].matchAll(/[ML](-?[\d.]+),(-?[\d.]+)/g)].map(([,x,z])=>[Math.round((+x-m.mapX(0))*1000),Math.round((+z-m.mapY(0))*1000)]);
 for(const k of ['coastPath','satelliteCoastPath','eastRangeTrailPath','eastRangeCoastPath','northTerraceCoastPath','northTerraceTrailPath'])assert.deepEqual(points(M,k),points(O,k),k+' world geometry unchanged');
 assert.notDeepEqual(points(M,'travelCoastPath'),points(O,'travelCoastPath'),'expanded coastal home shoulders must appear on the map');
}
const south=M.regionMapGeometry.find(o=>o.region.id==='south-islet');
const coastline=[...south.coast.matchAll(/[ML](-?[\d.]+),(-?[\d.]+)/g)].map(([,x,z])=>[+x-M.mapX(0),+z-M.mapY(0)]);
assert(Math.max(...coastline.map(p=>p[0]))>9&&Math.min(...coastline.map(p=>p[0]))< -9);
assert(A.travelIsletDry(8,61)&&A.travelIsletDry(-8,61));
console.log('PASS '+R.WORLD_REGIONS.length+' geographic regions, 86k lattice samples exact movement/shore, '+routes+' seamless two-hero live routes, original unaffected map geometry and expanded south coastline, future world-envelope expansion and zoomed waypoint');
