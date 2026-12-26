const assert=require('node:assert/strict');
const path=process.argv[2],A=require(path+'/island.js'),S=require(path+'/scenery.js'),T=require(path+'/travel.js'),R=require(path+'/world-regions.js'),M=require(path+'/exploration-map.js'),W=require(path+'/custom-waypoint.js'),V=require(path+'/map-view.js'),{Game}=require(path+'/play.js');
const road=[[-2,22],[-7,20],[-12,19],[-18,16],[-23,13],[-28,10],[-29,7],[-28.8,2],[-28,-.5],[-28.5,-3.8],[-27.2,-6.05],[-26,-6.15],[-24.8,-6.1],...A.saddleSouthRoad.slice(1),...A.saddleNorthRoad.slice(1),...A.coastalPineTrail,...A.westValleyTrail.slice(1),...A.westValleyLoop.slice(1,9)];
const outbound=[...road,...A.amberCrestTrail],back=[...A.amberCrestReturn.slice(1),...A.amberCrestTrail.slice(0,3).reverse(),...A.westValleyLoop.slice(9),...A.westValleyTrail.slice(0,-1).reverse(),...road.slice(0,road.length-A.westValleyTrail.length-7).reverse(),[0,20]];
let slope=0,clear=Infinity,min=Infinity,max=0;
for(const trail of [A.amberCrestTrail,A.amberCrestReturn])for(let i=1;i<trail.length;i++)for(let j=0;j<=32;j++){
 const [a,b]=trail[i-1],[c,d]=trail[i],t=j/32,x=a+(c-a)*t,z=b+(d-b)*t,y=A.height(x,z);
 min=Math.min(min,y);max=Math.max(max,y);assert(y>.75&&T.travelBounds('mainland',x,z),'dry connected route');
 for(const [X,Z,r] of A.obstacles){const d=Math.hypot(x-X,z-Z)-r;clear=Math.min(clear,d);assert(d>.32,'obstacle clearance');}
 if(j){let q=(j-1)/32,X=a+(c-a)*q,Z=b+(d-b)*q;slope=Math.max(slope,Math.abs(y-A.height(X,Z))/Math.hypot(x-X,z-Z));}
}
assert(slope<1.5&&min>4&&max>9.5&&clear>1);
assert.equal(R.regionForPosition('mainland',-74,2.1).id,'west-valley');
assert.deepEqual(R.WORLD_MAP,{minX:-90,minZ:-80,extent:160});assert.equal(W.customWaypointAt(-74,2.1,false)?.zone,'mainland');
const zoom=V.centerMapPlayer(V.defaultMapView(),M.mapX(-74),M.mapY(2.1)),box=V.mapViewBox(zoom);
assert.deepEqual(W.customWaypointFromMap(zoom,(M.mapX(-74)-box.x)/box.span,(M.mapY(2.1)-box.y)/box.span,false),{x:-74,z:2.1,zone:'mainland'});
const geom=M.regionMapGeometry.find(r=>r.region.id==='west-valley');assert(geom.sections.some(p=>p.high>6));
for(const p of geom.sections)assert(M.mapX(p.x)>=0&&M.mapX(p.x)<=V.MAP_EXTENT&&M.mapY(p.low)>=0&&M.mapY(p.high)<=V.MAP_EXTENT);
const mm=R.regionById('west-valley').minimap;
for(let x=-90;x<=-49;x+=.25)for(let z=-34;z<=9.3;z+=.25)if(A.westValleyDry(x,z))assert(Math.hypot((x-mm.x)*mm.scale,(z-mm.z)*mm.scale)<40,'local minimap player glyph remains inside circle');
const terrain=S.amberCrestTerrain().finish(),rocks=S.amberCrestScenery().finish();
assert(terrain.length/7<2200&&rocks.length/7<3500&&terrain.every(Number.isFinite)&&rocks.every(Number.isFinite));
let seam=0;
for(let i=0;i<terrain.length;i+=7){const x=terrain[i],z=terrain[i+2];assert(z>=.625);assert(Math.abs(terrain[i+1]-A.height(x,z))<1e-5);if(z===.625)seam++;}
assert(seam>12);
const triGround=(x,z)=>{const a=Math.floor((x+55)/.625)*.625-55,b=Math.floor((z+55)/.625)*.625-55,u=(x-a)/.625,v=(z-b)/.625;const h00=A.height(a,b),h10=A.height(a+.625,b),h01=A.height(a,b+.625),h11=A.height(a+.625,b+.625);return u>=v?h00*(1-u)+h10*(u-v)+h11*v:h00*(1-v)+h01*(v-u)+h11*u;};
for(let p=0;p<A.amberCrestRocks.length;p++)for(let i=0;i<7;i++)for(const v of [0,1,5]){const k=(p*315+i*6+v)*7,x=rocks[k],z=rocks[k+2];assert(rocks[k+1]<=triGround(x,z)+1e-4,'chalk fins fully grounded');}
function steer(g,x,z,hz,sprint){g.run=sprint;for(let i=0;i<40*hz;i++){const dx=x-g.x,dz=z-g.z,d=Math.hypot(dx,dz);if(d<.40){g.stickX=g.stickY=0;g.run=false;if(!g.air)return;}else{g.stickX=dx/d;g.stickY=dz/d;}g.update(1/hz);}assert.fail('blocked route '+[g.x,g.z,x,z,g.hp,g.air]);}
let count=0,minHp=5;
for(const cleared of [false,true])for(const hero of [0,1])for(const hz of [20,30,60,120])for(const sprint of [false,true]){
 const g=new Game();g.hero=hero;if(cleared)g.enemies=[];
 for(const p of outbound){steer(g,...p,hz,sprint);minHp=Math.min(minHp,g.hp);assert(g.hp>0&&!g.shoreRecoveryCount);}
 assert(R.regionForPosition(g.travelZone,g.x,g.z).id==='west-valley'&&g.travelZone==='mainland'&&g.travelCount===0&&Math.hypot(g.x+74,g.z-2.1)<.45&&g.y>9.3);
 for(const p of back){steer(g,...p,hz,sprint);minHp=Math.min(minHp,g.hp);assert(g.hp>0&&!g.shoreRecoveryCount);}
 assert(Math.hypot(g.x,g.z-20)<.45&&g.travelCount===0);count++;
}
for(const p of A.amberCrestRocks){assert(A.westValleyDry(p.x,p.z));const g=new Game();g.enemies=[];g.x=p.x-1.6;g.z=p.z;g.y=A.height(g.x,g.z);for(let i=0;i<30;i++)g.move(Math.PI*.5,1.0,.10);assert(Math.hypot(g.x-p.x,g.z-p.z)>p.r+.319);}
for(const hero of [0,1]){
 const g=new Game();g.enemies=[];g.hero=hero;g.x=-74;g.z=2.1;g.y=A.height(g.x,g.z);g.supportY=g.y;
 for(let i=0;i<90;i++)g.update(1/60);
 g.x=-73;g.z=8.8;g.y=A.height(g.x,g.z);g.supportY=g.y;g.air=false;
 for(let i=0;i<10;i++)g.update(1/60);
 assert(g.shoreRecoveryCount===1&&Math.hypot(g.x+74,g.z-2.1)<.25&&g.hp===5);
 g.face=Math.PI*.5;g.skill();for(let i=0;i<50;i++)g.update(1/60);
 assert(g.fxEvents.find(e=>e.kind==='skill'||e.kind==='skillburst')?.x>-73.9,'skill target on new land');
}
if(process.argv[3]){
 const O=require(process.argv[3]+'/island.js'),OS=require(process.argv[3]+'/scenery.js');
 for(const k of ['trees','crystalPositions','enemySpawns','platforms','trialCheckpoints','eastRangeTrail','eastRangeLoop','northTerraceTrail','northTerraceLoop','westValleyTrail','westValleyLoop','westValleyTrees','amberCampTrail','amberCampObstacles'])assert.deepEqual(A[k],O[k],k);
 assert.deepEqual(A.obstacles,[...O.obstacles,...A.amberCrestObstacles]);
 assert.deepEqual(require(path+'/currency.js').coinPositions,require(process.argv[3]+'/currency.js').coinPositions);
 let changed=0,dry=0;for(let z=-75;z<=75;z+=.5)for(let x=-92;x<=75;x+=.5){const h=A.height(x,z),o=O.height(x,z);if(h!==o){assert(A.amberCrestBounds(x,z));changed++;if(o<.12&&h>.75)dry++;}}
 assert(changed>600&&dry>350);console.log('changed local half-metre samples '+changed+', formerly ocean dry sites '+dry+' (~'+(dry*.25).toFixed(0)+' sq.m)');
 for(const m of [...O.crystalPositions,...require(process.argv[3]+'/currency.js').coinPositions,...O.westValleyTrees])assert.equal(A.height(m.x,m.z),O.height(m.x,m.z));
 for(const [x,z] of [...O.coastalPineTrail,...O.coastalPineReturn,...O.eastRangeTrail,...O.eastRangeLoop,...O.northTerraceTrail,...O.northTerraceLoop,...O.westValleyTrail,...O.westValleyLoop,...O.amberCampTrail])assert.equal(A.height(x,z),O.height(x,z));
 assert.deepEqual(S.amberCampMesh().finish(),OS.amberCampMesh().finish());assert.deepEqual(S.amberCampFloor().finish(),OS.amberCampFloor().finish());
 const m=S.meadow(),om=OS.meadow();for(let i=0;i<m.length;i++)assert.deepEqual(m[i].mesh.finish(),om[i].mesh.finish());
 // All previous exact legacy decomposition samples remain identical;
 // separate new explicit term is tested over the entire expanded world.
 for(let x=-90;x<=55;x+=.625)for(let z=-55;z<=55;z+=.625){
  const v=A.baseHeight(x,z)+A.headlandLift(x,z)+A.coastRavineLift(x,z)+A.ruinApproachLift(x,z)+A.northCapeLift(x,z);
  assert.equal(A.height(x,z),A.northMoorHeight(x,z,A.amberCrestHeight(x,z,A.westValleyHeight(x,z,A.northTerraceHeight(x,z,Math.max(v,A.satelliteHeight(x,z)))))));
 }
}
console.log('PASS Amber crest '+count+' actual hero/rate/pace trips, min HP '+minHp+', slope '+slope.toFixed(3)+', min height '+min.toFixed(3)+', peak '+max.toFixed(3)+', clearance '+clear.toFixed(3)+'; recovery, collision, map; '+terrain.length/7+' extra terrain + '+rocks.length/7+' chalk/flower verts');
