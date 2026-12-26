const assert=require('node:assert/strict');
const path=process.argv[2],A=require(path+'/island.js'),S=require(path+'/scenery.js'),T=require(path+'/travel.js'),R=require(path+'/world-regions.js'),M=require(path+'/exploration-map.js'),W=require(path+'/custom-waypoint.js'),{Game}=require(path+'/play.js');
const road=[[0,16],[0,8],[0,0],[8,-8],[13,-11],[16,-11],[20,-11],[24,-14],...A.cottageTrail,...A.coveLinkTrail.slice(1,4),...A.limestoneNeedleTrail,...A.limestoneNeedleReturn.slice(1,12),...A.eastRangeTrail,...A.eastRangeLoop.slice(3,4)];
const outbound=[...road,...A.northTerraceTrail.slice(1)],back=[...A.northTerraceLoop.slice(1),...A.northTerraceTrail.slice(0,6).reverse(),...A.eastRangeLoop.slice(4),...A.eastRangeTrail.slice(0,9).reverse(),...road.slice(0,road.length-A.eastRangeTrail.length-1).reverse(),[0,20]];
let slope=0,clear=Infinity,min=Infinity;
for(const trail of [A.northTerraceTrail,A.northTerraceLoop])for(let i=1;i<trail.length;i++)for(let j=0;j<=32;j++){
 const [a,b]=trail[i-1],[c,d]=trail[i],t=j/32,x=a+(c-a)*t,z=b+(d-b)*t,y=A.height(x,z);
 min=Math.min(min,y);assert(y>.75&&T.travelBounds('mainland',x,z),'dry connected route');
 for(const [X,Z,r] of A.obstacles){const d=Math.hypot(x-X,z-Z)-r;clear=Math.min(clear,d);assert(d>.32,'obstacle clearance');}
 if(j){let q=(j-1)/32,X=a+(c-a)*q,Z=b+(d-b)*q;slope=Math.max(slope,Math.abs(y-A.height(X,Z))/Math.hypot(x-X,z-Z));}
}
assert(slope<1.6&&min>.75&&clear>.32);
const region=R.regionForPosition('mainland',64.1,-47.4);assert.equal(region.id,'north-terraces');
assert.equal(R.WORLD_MAP.extent,160);assert.equal(W.customWaypointAt(61,-44,false)?.zone,'mainland');
const geometry=M.regionMapGeometry.find(r=>r.region.id==='north-terraces');assert(geometry.sections.length>44&&geometry.coast.length>500&&geometry.trail.length>80);
for(const p of geometry.sections){assert(M.mapX(p.x)>=0&&M.mapX(p.x)<=R.WORLD_MAP.extent&&M.mapY(p.low)>=0&&M.mapY(p.high)<=R.WORLD_MAP.extent);}
const terrain=S.northTerraceTerrain().finish(),rocks=S.northTerraceScenery().finish();
assert(terrain.length/7<4000&&rocks.length/7<4000&&terrain.every(Number.isFinite)&&rocks.every(Number.isFinite));
// The rendered lowest ring is buried in the real piecewise-linear
// terrain even on the downhill side, not floating above it.
const triGround=(x,z)=>{
 const a=Math.floor((x+55)/.625)*.625-55,b=Math.floor((z+55)/.625)*.625-55,u=(x-a)/.625,v=(z-b)/.625;
 const h00=A.height(a,b),h10=A.height(a+.625,b),h01=A.height(a,b+.625),h11=A.height(a+.625,b+.625);
 return u>=v?h00*(1-u)+h10*(u-v)+h11*v:h00*(1-v)+h01*(v-u)+h11*u;
};
for(let p=0;p<A.northTerraceStones.length;p++)for(let i=0;i<7;i++)for(const v of [0,1,5]){
 const k=(p*273+i*6+v)*7,x=rocks[k],z=rocks[k+2];
 assert(rocks[k+1]<=triGround(x,z)+1e-4,'stratum feet fully grounded');
}
let seam=0;
for(let i=0;i<terrain.length;i+=7){const x=terrain[i],z=terrain[i+2];assert(x>=55&&z<=-38.125);assert(Math.abs(terrain[i+1]-A.height(x,z))<1e-5);if(z===-38.125)seam++;}
assert(seam>12);
function steer(g,x,z,hz,sprint){g.run=sprint;for(let i=0;i<40*hz;i++){const dx=x-g.x,dz=z-g.z,d=Math.hypot(dx,dz);if(d<.40){g.stickX=g.stickY=0;g.run=false;if(!g.air)return;}else{g.stickX=dx/d;g.stickY=dz/d;}g.update(1/hz);}assert.fail('blocked route '+[g.x,g.z,x,z,g.hp,g.air]);}
let count=0,minHp=5;
for(const cleared of [false,true])for(const hero of [0,1])for(const hz of [20,30,60,120])for(const sprint of [false,true]){
 const g=new Game();g.hero=hero;if(cleared)g.enemies=[];
 for(const p of outbound){steer(g,...p,hz,sprint);minHp=Math.min(minHp,g.hp);assert(g.hp>0&&!g.shoreRecoveryCount);}
 assert(R.regionForPosition(g.travelZone,g.x,g.z).id==='north-terraces'&&g.travelZone==='mainland'&&g.travelCount===0&&Math.hypot(g.x-64.1,g.z+47.4)<.45);
 for(const p of back){steer(g,...p,hz,sprint);minHp=Math.min(minHp,g.hp);assert(g.hp>0&&!g.shoreRecoveryCount);}
 assert(Math.hypot(g.x,g.z-20)<.45&&g.travelCount===0);count++;
}
// Exact local shore recovery. Collision circles cover actual strata feet.
for(const p of A.northTerraceStones){assert(A.northTerraceDry(p.x,p.z));const g=new Game();g.enemies=[];g.x=p.x-1.6;g.z=p.z;g.y=A.height(g.x,g.z);for(let i=0;i<30;i++)g.move(Math.PI*.5,1.0,.10);assert(Math.hypot(g.x-p.x,g.z-p.z)>p.r+.319);}
for(const hero of [0,1]){
 const g=new Game();g.enemies=[];g.hero=hero;g.x=61.4;g.z=-43.1;g.y=A.height(g.x,g.z);g.supportY=g.y;
 for(let i=0;i<90;i++)g.update(1/60);
 g.x=69.6;g.z=-44;g.y=A.height(g.x,g.z);g.supportY=g.y;g.air=false;
 for(let i=0;i<10;i++)g.update(1/60);
 assert(g.shoreRecoveryCount===1&&Math.hypot(g.x-61.4,g.z+43.1)<.25&&g.hp===5);
 g.face=Math.PI*.5;g.skill();for(let i=0;i<50;i++)g.update(1/60);
 assert(g.fxEvents.find(e=>e.kind==='skill'||e.kind==='skillburst')?.x>61.5,'skill target on new land');
}
if(process.argv[3]){
 const O=require(process.argv[3]+'/island.js'),OS=require(process.argv[3]+'/scenery.js');
 for(const k of ['trees','crystalPositions','enemySpawns','platforms','trialCheckpoints','eastRangeTrail','eastRangeLoop'])assert.deepEqual(A[k],O[k],k);
 assert.deepEqual(A.obstacles,[...O.obstacles,...A.northTerraceObstacles]);
 assert.deepEqual(require(path+'/currency.js').coinPositions,require(process.argv[3]+'/currency.js').coinPositions);
 let changed=0,dry=0;for(let z=-70;z<=70;z+=.5)for(let x=-70;x<=70;x+=.5){const h=A.height(x,z),o=O.height(x,z);if(h!==o){assert(A.northTerraceBounds(x,z));changed++;if(o<.12&&h>.75)dry++;}}
 assert(changed>700&&dry>400);console.log('changed local half-metre samples '+changed+', formerly ocean dry sites '+dry+' (~'+(dry*.25).toFixed(0)+' sq.m)');
 for(const m of [...O.crystalPositions,...require(process.argv[3]+'/currency.js').coinPositions])assert.equal(A.height(m.x,m.z),O.height(m.x,m.z));
 const m=S.meadow(),om=OS.meadow();for(let i=0;i<m.length;i++)assert.deepEqual(m[i].mesh.finish(),om[i].mesh.finish());
}
console.log('PASS Stone Terraces '+count+' full hero/rate/pace trips, min HP '+minHp+', slope '+slope.toFixed(3)+', min height '+min.toFixed(3)+', clearance '+clear.toFixed(3)+'; recovery, collision, map; '+terrain.length/7+' extra terrain + '+rocks.length/7+' stone/foliage verts');
