const assert=require('node:assert/strict'),path=process.argv[2];
const A=require(path+'/island.js'),T=require(path+'/trail-hints.js'),C=require(path+'/currency.js'),M=require(path+'/exploration-map.js'),J=require(path+'/journal.js'),{Game}=require(path+'/play.js');
const road=[[-1,24],[-8,23],[-17,26],[-25,17],[-26,10],[-25,2],[-24.4,1.63]];
function steer(g,x,z,hz){g.run=true;for(let i=0;i<35*hz;i++){const dx=x-g.x,dz=z-g.z,d=Math.hypot(dx,dz);if(d<.30){g.stickX=g.stickY=0;g.run=false;if(!g.air)return;}else{g.stickX=dx/d;g.stickY=dz/d;}g.update(1/hz);}assert.fail('blocked trail route '+[g.x,g.z,x,z,g.hp,g.air]);}
const snap=g=>({...g,mainCount:g.mainCount,mainComplete:g.mainComplete,enemyMarkers:[],observationQuest:g.observationQuest,northMask:g.northMask,isletVanes:g.isletVanes,eastLanterns:g.eastLanterns});
const ledger=g=>({coins:g.coins,mainComplete:g.mainComplete,collected:g.collected,keeper:g.keeperQuest,mechanic:g.mechanicQuest,currency:g.currency,station:g.stationActive,amber:g.amberQuest,lanterns:g.eastLanterns,travel:g.travelCount,markerIds:M.explorationMarkers(snap(g),M.defaultMapFilters()).map(q=>q.id),journal:J.journalEntries(snap(g)).map(q=>q.id),hp:g.hp});
assert.equal(T.TRAIL_HINTS.length,A.trailSigns.length+1);
assert.equal(T.trailHintNearby(NaN,0,0),-1);
for(const [i,p]of T.TRAIL_HINTS.entries()){
 const ground=A.height(p.x,p.z);if(ground<=.75){assert.equal(T.trailHintNearby(p.x,ground,p.z),-1);continue;}
 assert.equal(T.trailHintNearby(p.x,ground,p.z),i);assert.equal(T.trailHintNearby(p.x,ground+5,p.z),-1);
}
for(const hero of [0,1])for(const hz of [20,30,60,120]){
 const g=new Game();g.hero=hero;assert.equal(g.trailHintNear,-1);assert(!g.trailHintOpen&&!g.toggleTrailHint(0));
 for(const p of road)steer(g,...p,hz);assert(g.hp===5&&!g.shoreRecoveryCount&&g.trailHintNear===0);
 const pre=ledger(g),position=[g.x,g.y,g.z,g.stamina,g.time];assert(!g.trailHintOpen&&!g.toggleTrailHint(1));assert(g.toggleTrailHint(0)&&g.trailHintOpen);assert.deepEqual(ledger(g),pre);assert.deepEqual([g.x,g.y,g.z,g.stamina,g.time],position);
 assert(g.toggleTrailHint(0)&&!g.trailHintOpen);assert(g.toggleTrailHint(0)&&g.trailHintOpen);
 g.paused=true;assert(!g.trailHintOpen&&!g.toggleTrailHint(0));g.update(1/hz);g.paused=false;assert(!g.trailHintOpen);
 assert(g.toggleTrailHint(0)&&g.trailHintOpen);g.jump();assert(!g.trailHintOpen&&!g.toggleTrailHint(0));for(let i=0;i<hz*2;i++)g.update(1/hz);assert(!g.trailHintOpen&&g.trailHintNear===0);
 assert(g.toggleTrailHint(0)&&g.trailHintOpen);steer(g,-25,3.8,hz);assert.equal(g.trailHintNear,-1);assert(!g.trailHintOpen);steer(g,-24.4,1.63,hz);assert.equal(g.trailHintNear,0);assert(!g.trailHintOpen);
 assert(g.toggleTrailHint(0));g.attack();assert(!g.trailHintOpen&&!g.toggleTrailHint(0));for(let i=0;i<hz*3;i++)g.update(1/hz);assert(!g.trailHintOpen);
 g.dismissTrailHint();assert(!g.trailHintOpen);
 const loaded=new Game();loaded.restoreProgress(C.decodeProgress(C.encodeProgress({keeper:g.keeperQuest,currency:g.currency,collected:g.collected,main:{complete:g.mainComplete,crystals:g.mainCrystals},mechanic:g.mechanicQuest,station:g.stationActive})));assert(!loaded.trailHintOpen);assert.equal(loaded.coins,g.coins);
}
// All authored signs read correctly when nearby and safe; third is often
// watched by a spirit, so the existing combat block must be respected.
for(const [i,p]of T.TRAIL_HINTS.entries()){
 if(A.height(p.x,p.z)<=.75)continue;
 const g=new Game();g.enemies=[];let found=false;
 for(let k=0;k<16;k++){const a=k*Math.PI/8,x=p.x+1.15*Math.cos(a),z=p.z+1.15*Math.sin(a);if(A.obstacles.some(([a,b,r])=>Math.hypot(x-a,z-b)<r+.32))continue;g.x=x;g.z=z;g.y=A.height(x,z);if(g.trailHintNear===i){found=true;break;}}
 assert(found,'accessible inscription '+i);const before=ledger(g);assert(g.toggleTrailHint(i)&&g.trailHintOpen);assert.deepEqual(ledger(g),before);g.travelZone='islet';assert(!g.trailHintOpen&&!g.toggleTrailHint(i));g.travelZone='mainland';g.update(0);g.respawn();assert(!g.trailHintOpen);
}
console.log('PASS optional trail inscriptions: 8 live-spawn trips both heroes/four rates; explicit read/close, leave/jump/pause/combat guards, no ledger/map/journal changes, all grounded signs accessible.');
