const assert=require('node:assert/strict'),path=process.argv[2];
const A=require(path+'/island.js'),F=require(path+'/flower-wind.js'),C=require(path+'/currency.js'),M=require(path+'/exploration-map.js'),J=require(path+'/journal.js'),{Mesh}=require(path+'/mesh.js'),{Game}=require(path+'/play.js');
const road=[[0,16],[0,8],[0,0],[0,-5],[0,-15],[-5,-16],[-8,-19],[-13,-22],...A.elderGroveTrail.slice(1,4),[-13.9,-30.1],[-13.3,-30.35]];
const snap=g=>({...g,mainCount:g.mainCount,mainComplete:g.mainComplete,enemyMarkers:[],observationQuest:g.observationQuest,northMask:g.northMask,isletVanes:g.isletVanes,eastLanterns:g.eastLanterns});
const ledger=g=>({coins:g.coins,mainComplete:g.mainComplete,collected:g.collected,keeper:g.keeperQuest,mechanic:g.mechanicQuest,currency:g.currency,station:g.stationActive,amber:g.amberQuest,lanterns:g.eastLanterns,travel:g.travelCount,markerIds:M.explorationMarkers(snap(g),M.defaultMapFilters()).map(q=>q.id),journal:J.journalEntries(snap(g)).map(q=>q.id),hp:g.hp});
assert(F.FLOWER_WIND_LENGTH>11&&F.FLOWER_WIND_LENGTH<12);
if(A.forestWindFlower){assert.equal(A.forestWindFlower.x,F.WIND_FLOWER.x);assert.equal(A.forestWindFlower.z,F.WIND_FLOWER.z);assert(A.forestWindFlower.r<.6);assert(A.forestWindFlowerObstacles.every(q=>A.obstacles.includes(q)));}
for(let i=1;i<F.FLOWER_WIND_ROUTE.length;i++)for(let j=0;j<=32;j++){
 const p=F.FLOWER_WIND_ROUTE[i-1],q=F.FLOWER_WIND_ROUTE[i],u=j/32,x=p[0]+(q[0]-p[0])*u,z=p[1]+(q[1]-p[1])*u;
 assert(A.height(x,z)>.75);assert(A.obstacles.every(([a,b,r])=>Math.hypot(x-a,z-b)>r+.32),'route centerline collision');
 const a=Math.atan2(q[0]-p[0],q[1]-p[1]);assert(F.flowerWindStrength(x,z,a)<=1&&F.flowerWindStrength(x,z,a+Math.PI)<=1);
}
assert.equal(F.flowerWindStrength(0,0,0),0);assert.equal(F.flowerWindStrength(NaN,0,0),0);assert.equal(F.flowerWindEnvelope(0),0);assert.equal(F.flowerWindEnvelope(F.FLOWER_WIND_SECONDS),0);
const m=new Mesh();let maxVerts=0;
for(let i=0;i<241;i++){
 const age=i/20,alpha=F.flowerWindMesh(m,age),raw=m.finish();assert(raw.every(Number.isFinite)&&raw.length%21===0&&alpha>=0&&alpha<=1);
 for(let j=6;j<raw.length;j+=7)assert(raw[j]>0&&raw[j]<=1,'visible magic alpha weight');
 maxVerts=Math.max(maxVerts,raw.length/7);if(age===0||age>=F.FLOWER_WIND_SECONDS)assert.equal(raw.length,0);
}
assert(maxVerts>600&&maxVerts<1500);
function walk(g,pts,hz,sprint){let max=0;for(const [x,z]of pts){g.run=sprint;let done=false;for(let i=0;i<40*hz;i++){const dx=x-g.x,dz=z-g.z,d=Math.hypot(dx,dz);if(d<.30){g.stickX=g.stickY=0;g.run=false;if(!g.air){done=true;break;}}else{g.stickX=dx/d;g.stickY=dz/d;}max=Math.max(max,g.flowerWindBoost);g.update(1/hz);}assert(done,'blocked wind route '+[g.x,g.z,x,z]);assert(g.hp===5&&!g.shoreRecoveryCount&&g.travelCount===0);}return max;}
let runs=0,minSavings=Infinity;
for(const hero of [0,1])for(const hz of [20,30,60,120])for(const sprint of [false,true]){
  const a=new Game(),b=new Game();a.hero=b.hero=hero;
  for(const g of [a,b]){assert(!g.flowerWindActive&&!g.startFlowerWind());walk(g,road,hz,sprint);assert(g.flowerWindNear&&g.canStartFlowerWind);}
  const before=ledger(a),position=[a.x,a.y,a.z,a.time,a.stamina];
  a.paused=true;assert(!a.startFlowerWind());a.paused=false;a.air=true;assert(!a.startFlowerWind());a.air=false;
  assert(a.startFlowerWind()&&!a.startFlowerWind());assert.deepEqual(ledger(a),before);assert.deepEqual([a.x,a.y,a.z,a.time,a.stamina],position);
  for(let i=0;i<Math.ceil(.5*hz);i++){a.update(1/hz);b.update(1/hz);}
  // Wind never steers the character or gives a free sprint with no input.
  assert.equal(a.flowerWindBoost,0);assert.deepEqual([a.x,a.y,a.z],[b.x,b.y,b.z]);
  const t=a.time,u=b.time;const max=walk(a,F.FLOWER_WIND_ROUTE.slice(1),hz,sprint);walk(b,F.FLOWER_WIND_ROUTE.slice(1),hz,sprint);
  const boosted=a.time-t,plain=b.time-u;assert(max>.12&&max<=F.FLOWER_WIND_BOOST&&boosted<plain,'effective tailwind '+[hero,hz,sprint,max,boosted,plain]);minSavings=Math.min(minSavings,1-boosted/plain);
  assert(a.flowerWindActive&&a.stamina===b.stamina&&a.coins===b.coins&&a.mainComplete===b.mainComplete&&a.collected===b.collected);
  // Actual controls can turn around; no persistent lock, no automatic travel.
  walk(a,F.FLOWER_WIND_ROUTE.slice(0,-1).reverse(),hz,sprint);assert(a.flowerWindNear);
  for(let i=0;i<Math.ceil((F.FLOWER_WIND_SECONDS-a.flowerWindAge+.10)*hz);i++)a.update(1/hz);
  // The number of iterations above depends on age, so finish the remaining time.
  while(a.flowerWindActive)a.update(1/hz);
  assert(!a.flowerWindActive&&a.canStartFlowerWind&&a.startFlowerWind());
  a.respawn();assert(!a.flowerWindActive);runs++;
}
// Guards: direction reverse and perpendicular, movement away, combat and
// parkour get zero speed gain even with a still-visible local stream.
const g=new Game();g.enemies=[];g.x=-13.3;g.z=-30.35;g.y=A.height(g.x,g.z);assert(g.startFlowerWind());for(let i=0;i<30;i++)g.update(1/60);
const p=F.flowerWindRouteAt(5),forward=Math.atan2(p.dx,p.dz);g.x=p.x;g.z=p.z;g.y=A.height(g.x,g.z);
const aim=a=>{g.stickX=Math.sin(a+g.yaw);g.stickY=Math.cos(a+g.yaw);};aim(forward);assert(g.flowerWindBoost>.24);aim(forward+Math.PI);assert.equal(g.flowerWindBoost,0);aim(forward+Math.PI/2);assert.equal(g.flowerWindBoost,0);
aim(forward);for(const field of ['air','inCurrent','plungeActive','paused']){g[field]=true;assert.equal(g.flowerWindBoost,0,field);g[field]=false;}
for(const field of ['attackLeft','dashLeft','skillLeft','heavyLeft','slideLeft','rollLeft','ultimateLeft']){g[field]=.4;assert.equal(g.flowerWindBoost,0,field);g[field]=0;}
g.travelZone='islet';assert(!g.flowerWindActive&&!g.startFlowerWind());g.travelZone='mainland';
g.restoreProgress(C.decodeProgress(C.encodeProgress({currency:g.currency,keeper:g.keeperQuest})));assert(!g.flowerWindActive);
console.log('PASS flower tailwind '+runs+' live-spawn paired routes (both heroes/four rates/walk+sprint), minimum measured route-time saving '+(100*minSavings).toFixed(1)+'%, max '+maxVerts+' visual vertices; movement/combat/pause/air/expiry/no-reward guards, old return path.');
