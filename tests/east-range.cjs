const assert=require('node:assert/strict');
const A=require(process.argv[2]+'/island.js'),S=require(process.argv[2]+'/scenery.js'),T=require(process.argv[2]+'/travel.js'),M=require(process.argv[2]+'/exploration-map.js'),W=require(process.argv[2]+'/custom-waypoint.js'),{Game}=require(process.argv[2]+'/play.js');
const road=[[0,16],[0,8],[0,0],[8,-8],[13,-11],[16,-11],[20,-11],[24,-14],...A.cottageTrail,...A.coveLinkTrail.slice(1,4),...A.limestoneNeedleTrail,...A.limestoneNeedleReturn.slice(1,12)];
const outbound=[...road,...A.eastRangeTrail],back=[...A.eastRangeLoop.slice(3),...A.eastRangeTrail.slice(0,9).reverse(),...road.slice().reverse(),[0,20]];
let slope=0,clear=Infinity,min=Infinity;
for(const path of [A.eastRangeTrail,A.eastRangeLoop])for(let i=1;i<path.length;i++)for(let j=0;j<=32;j++){
 const [a,b]=path[i-1],[c,d]=path[i],t=j/32,x=a+(c-a)*t,z=b+(d-b)*t;
 min=Math.min(min,A.height(x,z));assert(A.height(x,z)>.75&&T.travelBounds('mainland',x,z),'dry connected trail');
 assert(!T.travelBounds('islet',x,z));for(const [X,Z,r] of A.obstacles){clear=Math.min(clear,Math.hypot(X-x,Z-z)-r);assert(Math.hypot(X-x,Z-z)>r+.32);}
 if(j>0){const u=(j-1)/32,x0=a+(c-a)*u,z0=b+(d-b)*u;slope=Math.max(slope,Math.abs(A.height(x,z)-A.height(x0,z0))/Math.hypot(x-x0,z-z0));}
}
assert(slope<1.10&&clear>.32);
assert(A.eastRangeDry(60.25,-24.25)&&A.radius(60.25,-24.25)>52);
const {MAP_EXTENT}=require(process.argv[2]+'/map-view.js');
assert(M.eastRangeMapSections.length>95&&M.eastRangeMapSections.every(p=>M.mapX(p.x)>=0&&M.mapX(p.x)<=MAP_EXTENT&&M.mapY(p.low)>=0&&M.mapY(p.high)<=MAP_EXTENT));
assert.equal(W.customWaypointAt(60.25,-24.25,false)?.zone,'mainland');
assert.equal(W.customWaypointAt(60,-10,false),null);
const mesh=S.eastRangeTerrain().finish(),trees=S.eastRangeScenery().finish();
assert(mesh.length%21===0&&mesh.length>10000&&mesh.length/7<6000&&mesh.every(Number.isFinite));
assert(trees.length%21===0&&trees.length/7<7000&&trees.every(Number.isFinite));
// New ground uses exact old lattice and original geometry diagonal.
let seam=0;for(let i=0;i<mesh.length;i+=7){const x=mesh[i],z=mesh[i+2];assert(x>=55&&x<=71.25);assert(Math.abs(mesh[i+1]-A.height(x,z))<1e-5);if(x===55)seam++;}
assert(seam>20);
for(const p of A.eastRangeTrees){assert(A.eastRangeDry(p.x,p.z));const g=new Game();g.enemies=[];g.x=p.x-1.6;g.z=p.z;g.y=A.height(g.x,g.z);for(let i=0;i<30;i++)g.move(Math.PI*.5,1.0,.10);assert(Math.hypot(g.x-p.x,g.z-p.z)>p.r+.319);}
function steer(g,x,z,hz,sprint){g.run=sprint;for(let i=0;i<40*hz;i++){const dx=x-g.x,dz=z-g.z,d=Math.hypot(dx,dz);if(d<.40){g.stickX=g.stickY=0;g.run=false;if(!g.air)return;}else{g.stickX=dx/d;g.stickY=dz/d;}g.update(1/hz);}assert.fail('blocked route '+[g.x,g.z,x,z,g.hp,g.air]);}
let count=0,minHp=5;
for(const cleared of [false,true])for(const hero of [0,1])for(const hz of [20,30,60,120])for(const sprint of [false,true]){
 const g=new Game();g.hero=hero;if(cleared)g.enemies=[];
 for(const p of outbound){steer(g,...p,hz,sprint);minHp=Math.min(minHp,g.hp);assert(g.hp>0&&!g.shoreRecoveryCount);}
 assert(A.radius(g.x,g.z)>60&&g.travelZone==='mainland'&&g.travelCount===0&&Math.hypot(g.x-64.4,g.z+29.3)<.45);
 for(const p of back){steer(g,...p,hz,sprint);minHp=Math.min(minHp,g.hp);assert(g.hp>0&&!g.shoreRecoveryCount);}
 assert(Math.hypot(g.x,g.z-20)<.45&&g.travelCount===0);count++;
}
// Safe shore is now local to the new region, not the old spawn. Both
// ordinary recovery and the unchanged original travel-zone guard work.
for(const hero of [0,1]){
 const g=new Game();g.enemies=[];g.hero=hero;g.x=60.25;g.z=-24.25;g.y=A.height(g.x,g.z);g.supportY=g.y;
 for(let i=0;i<90;i++)g.update(1/60);
 g.x=68.7;g.z=-25.1;g.y=A.height(g.x,g.z);g.supportY=g.y;g.air=false;
 for(let i=0;i<8;i++)g.update(1/60);
 assert(g.shoreRecoveryCount===1&&Math.hypot(g.x-60.25,g.z+24.25)<.2&&g.hp===5);
 g.face=Math.PI*.5;g.skill();for(let i=0;i<50;i++)g.update(1/60);
 const skill=g.fxEvents.find(e=>e.kind==='skill'||e.kind==='skillburst');assert(skill&&skill.x>61,'new-region skill target not clamped to player');
}
if(process.argv[3]){
 const O=require(process.argv[3]+'/island.js'),OS=require(process.argv[3]+'/scenery.js'),OT=require(process.argv[3]+'/travel.js');
 for(const k of ['trees','crystalPositions','enemySpawns','platforms','trialCheckpoints'])assert.deepEqual(A[k],O[k],k);
 assert.deepEqual(A.obstacles,[...O.obstacles,...A.eastRangeObstacles]);
 assert.deepEqual(require(process.argv[2]+'/currency.js').coinPositions,require(process.argv[3]+'/currency.js').coinPositions);
 let changed=0,dry=0;for(let z=-70;z<=70;z+=.5)for(let x=-70;x<=70;x+=.5){
  const h=A.height(x,z),o=O.height(x,z);if(h!==o){assert(x>41.35&&x<70.75&&z>-37.15&&z<-12.65);changed++;if(o<.12&&h>.75)dry++;}
  else if(!A.eastRangeBounds(x,z))assert.equal(T.travelBounds('mainland',x,z),OT.travelBounds('mainland',x,z));
 }
 assert(changed>1000&&dry>650);
 for(const m of [...O.crystalPositions,...require(process.argv[3]+'/currency.js').coinPositions])assert.equal(A.height(m.x,m.z),O.height(m.x,m.z));
 const m=S.meadow(),om=OS.meadow();for(let i=0;i<m.length;i++)if(m[i].x!==40||m[i].z!==-24&&m[i].z!==-40)assert.deepEqual(m[i].mesh.finish(),om[i].mesh.finish());
 console.log('changed local half-metre samples '+changed+', formerly ocean dry sites '+dry);
}
console.log('PASS continuous East Range: '+count+' full hero/rate/pace trips, min HP '+minHp+', slope '+slope.toFixed(3)+', min height '+min.toFixed(3)+', clearance '+clear.toFixed(3)+'; actual shore recovery and map reach, '+mesh.length/7+' terrain + '+trees.length/7+' foliage vertices');
