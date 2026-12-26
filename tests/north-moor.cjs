const assert=require('node:assert/strict');
const dir=process.argv[2],A=require(dir+'/island.js'),S=require(dir+'/scenery.js'),T=require(dir+'/travel.js'),R=require(dir+'/world-regions.js'),M=require(dir+'/exploration-map.js'),W=require(dir+'/custom-waypoint.js'),V=require(dir+'/map-view.js'),{Game}=require(dir+'/play.js');
const road=[[0,16],[0,8],[0,0],[0,-5],[0,-15],[-5,-16],[-8,-19],[-13,-22],[-17,-22],[-19,-20],[-21,-18],...A.northArchTrail];
const outbound=[...road,...A.northMoorTrail.slice(1)],back=[...A.northMoorReturn.slice(1),...A.northMoorTrail.slice(0,6).reverse(),...road.slice(0,-1).reverse(),[0,20]];
let slope=0,clear=Infinity,min=Infinity,max=0;
for(const trail of [A.northMoorTrail,A.northMoorReturn])for(let i=1;i<trail.length;i++)for(let j=0;j<=32;j++){
 const [a,b]=trail[i-1],[c,d]=trail[i],t=j/32,x=a+(c-a)*t,z=b+(d-b)*t,y=A.height(x,z);
 min=Math.min(min,y);max=Math.max(max,y);assert(y>.75&&T.travelBounds('mainland',x,z)&&T.travelDryGround('mainland',x,z),'dry connected route');
 for(const [X,Z,r] of A.obstacles){const d=Math.hypot(x-X,z-Z)-r;clear=Math.min(clear,d);assert(d>.32,'obstacle clearance');}
 if(j){let q=(j-1)/32,X=a+(c-a)*q,Z=b+(d-b)*q;slope=Math.max(slope,Math.abs(y-A.height(X,Z))/Math.hypot(x-X,z-Z));}
}
assert(slope<1.5&&min>1.3&&max>3.4&&clear>.8);
assert.equal(R.regionForPosition('mainland',-26,-58.8).id,'north-moor');
assert.deepEqual(R.WORLD_MAP,{minX:-90,minZ:-80,extent:160});assert.equal(W.customWaypointAt(-26,-58.8,false)?.zone,'mainland');
const zoom=V.centerMapPlayer(V.defaultMapView(),M.mapX(-26),M.mapY(-58.8)),box=V.mapViewBox(zoom);
const pin=W.customWaypointFromMap(zoom,(M.mapX(-26)-box.x)/box.span,(M.mapY(-58.8)-box.y)/box.span,false);
assert(pin?.zone==='mainland'&&Math.hypot(pin.x+26,pin.z+58.8)<1e-8);
const geom=M.regionMapGeometry.find(r=>r.region.id==='north-moor');assert(geom.sections.some(p=>p.low<-64));for(const p of geom.sections)assert(M.mapX(p.x)>=0&&M.mapX(p.x)<=V.MAP_EXTENT&&M.mapY(p.low)>=0&&M.mapY(p.high)<=V.MAP_EXTENT);
const mm=R.regionById('north-moor').minimap;
for(let x=-41;x<=-15;x+=.25)for(let z=-68.3;z<=-38.25;z+=.25)if(A.northMoorDry(x,z))assert(Math.hypot((x-mm.x)*mm.scale,(z-mm.z)*mm.scale)<40,'local minimap player glyph remains inside circle');
const terrain=S.northMoorTerrain().finish(),stones=S.northMoorStoneCircle().finish(),flora=S.northMoorFlora().finish();
assert(terrain.length/7<4000&&stones.length/7<1500&&flora.length/7<3000&&[terrain,stones,flora].every(m=>m.every(Number.isFinite)&&m.length%21===0));
let seam=0;for(let i=0;i<terrain.length;i+=7){const x=terrain[i],z=terrain[i+2];assert(z<=-55);assert(Math.abs(terrain[i+1]-A.height(x,z))<1e-5);if(z===-55)seam++;}assert(seam>12);
const triGround=(x,z)=>{const a=Math.floor((x+55)/.625)*.625-55,b=Math.floor((z+55)/.625)*.625-55,u=(x-a)/.625,v=(z-b)/.625;const h00=A.height(a,b),h10=A.height(a+.625,b),h01=A.height(a,b+.625),h11=A.height(a+.625,b+.625);return u>=v?h00*(1-u)+h10*(u-v)+h11*v:h00*(1-v)+h01*(v-u)+h11*u;};
// 180 verts per beveled standing stone: base section first 8 quads.
for(let p=0;p<6;p++)for(let i=0;i<8;i++)for(const v of [0,1,5]){const k=(p*180+i*6+v)*7,x=stones[k],z=stones[k+2];assert(stones[k+1]<=triGround(x,z)+1e-4,'stone grounded');}
function steer(g,x,z,hz,sprint){g.run=sprint;for(let i=0;i<40*hz;i++){const dx=x-g.x,dz=z-g.z,d=Math.hypot(dx,dz);if(d<.40){g.stickX=g.stickY=0;g.run=false;if(!g.air)return;}else{g.stickX=dx/d;g.stickY=dz/d;}g.update(1/hz);}assert.fail('blocked route '+[g.x,g.z,x,z,g.hp,g.air]);}
let count=0,minHp=5;
for(const cleared of [false,true])for(const hero of [0,1])for(const hz of [20,30,60,120])for(const sprint of [false,true]){
 const g=new Game();g.hero=hero;if(cleared)g.enemies=[];
 for(const p of outbound){steer(g,...p,hz,sprint);minHp=Math.min(minHp,g.hp);assert(g.hp>0&&!g.shoreRecoveryCount);}
 assert(R.regionForPosition(g.travelZone,g.x,g.z).id==='north-moor'&&g.travelZone==='mainland'&&g.travelCount===0&&Math.hypot(g.x+26,g.z+58.8)<.45);
 for(const p of back){steer(g,...p,hz,sprint);minHp=Math.min(minHp,g.hp);assert(g.hp>0&&!g.shoreRecoveryCount);}
 assert(Math.hypot(g.x,g.z-20)<.45&&g.travelCount===0);count++;
}
for(const [x,z,r] of A.northMoorObstacles){assert(A.northMoorDry(x,z));const g=new Game();g.enemies=[];g.x=x-1.6;g.z=z;g.y=A.height(g.x,g.z);for(let i=0;i<30;i++)g.move(Math.PI*.5,1.0,.10);assert(Math.hypot(g.x-x,g.z-z)>r+.319);}
for(const hero of [0,1]){
 const g=new Game();g.enemies=[];g.hero=hero;g.x=-26;g.z=-58.8;g.y=A.height(g.x,g.z);g.supportY=g.y;
 for(let i=0;i<90;i++)g.update(1/60);
 g.x=-27;g.z=-67.5;g.y=A.height(g.x,g.z);g.supportY=g.y;g.air=false;
 for(let i=0;i<10;i++)g.update(1/60);
 assert(g.shoreRecoveryCount===1&&Math.hypot(g.x+26,g.z+58.8)<.25&&g.hp===5);
 g.face=Math.PI*.5;g.skill();for(let i=0;i<50;i++)g.update(1/60);
 assert(g.fxEvents.find(e=>e.kind==='skill'||e.kind==='skillburst')?.x>-25.9,'skill target on new land');
}
if(process.argv[3]){
 const O=require(process.argv[3]+'/island.js'),OS=require(process.argv[3]+'/scenery.js');
 for(const k of ['trees','crystalPositions','enemySpawns','platforms','trialCheckpoints','eastRangeTrail','eastRangeLoop','northTerraceTrail','northTerraceLoop','westValleyTrail','westValleyLoop','westValleyTrees','amberCampTrail','amberCampObstacles','amberCrestTrail','amberCrestReturn','northArchTrail'])assert.deepEqual(A[k],O[k],k);
 assert.deepEqual(A.obstacles,[...O.obstacles,...A.northMoorObstacles]);
 assert.deepEqual(require(dir+'/currency.js').coinPositions,require(process.argv[3]+'/currency.js').coinPositions);
 let changed=0,dry=0;for(let z=-75;z<=75;z+=.5)for(let x=-92;x<=75;x+=.5){const h=A.height(x,z),o=O.height(x,z);if(h!==o){assert(A.northMoorBounds(x,z));changed++;if(o<.12&&h>.75)dry++;}}
 assert(changed>900&&dry>750);console.log('changed local half-metre samples '+changed+', formerly ocean dry sites '+dry+' (~'+(dry*.25).toFixed(0)+' sq.m)');
 for(const m of [...O.crystalPositions,...require(process.argv[3]+'/currency.js').coinPositions,...O.westValleyTrees])assert.equal(A.height(m.x,m.z),O.height(m.x,m.z));
 for(const [x,z] of [...O.coastalPineTrail,...O.coastalPineReturn,...O.eastRangeTrail,...O.eastRangeLoop,...O.northTerraceTrail,...O.northTerraceLoop,...O.westValleyTrail,...O.westValleyLoop,...O.amberCampTrail,...O.amberCrestTrail,...O.amberCrestReturn,...O.northArchTrail])assert.equal(A.height(x,z),O.height(x,z));
 assert.deepEqual(S.amberCampMesh().finish(),OS.amberCampMesh().finish());assert.deepEqual(S.amberCrestScenery().finish(),OS.amberCrestScenery().finish());
 const m=S.meadow(),om=OS.meadow();for(let i=0;i<m.length;i++)if(!(m[i].z===-40&&m[i].x===-24))assert.deepEqual(m[i].mesh.finish(),om[i].mesh.finish(),'old meadow outside new neck tile');
 for(let x=-90;x<=55;x+=.625)for(let z=-68.75;z<=55;z+=.625){
  const v=A.baseHeight(x,z)+A.headlandLift(x,z)+A.coastRavineLift(x,z)+A.ruinApproachLift(x,z)+A.northCapeLift(x,z);
  assert.equal(A.height(x,z),A.northMoorHeight(x,z,A.amberCrestHeight(x,z,A.westValleyHeight(x,z,A.northTerraceHeight(x,z,Math.max(v,A.satelliteHeight(x,z)))))));
 }
}
console.log('PASS Northern moor '+count+' actual hero/rate/pace trips, min HP '+minHp+', slope '+slope.toFixed(3)+', min height '+min.toFixed(3)+', peak '+max.toFixed(3)+', clearance '+clear.toFixed(3)+'; recovery, collision, map; '+terrain.length/7+' extra terrain + '+stones.length/7+' standing stones + '+flora.length/7+' heather refs');
