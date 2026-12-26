const assert=require('node:assert/strict'),path=process.argv[2];
const A=require(path+'/island.js'),Q=require(path+'/amber-camp.js'),C=require(path+'/currency.js'),M=require(path+'/exploration-map.js'),J=require(path+'/journal.js'),W=require(path+'/journal-waypoint.js'),{Game}=require(path+'/play.js');
const {AMBER_CAMP,AMBER_SATCHEL}=Q;
const road=[[-2,22],[-7,20],[-12,19],[-18,16],[-23,13],[-28,10],[-29,7],[-28.8,2],[-28,-.5],[-28.5,-3.8],[-27.2,-6.05],[-26,-6.15],[-24.8,-6.1],...A.saddleSouthRoad.slice(1),...A.saddleNorthRoad.slice(1),...A.coastalPineTrail,...A.westValleyTrail.slice(1,11)];
const spur=[[-69.5,-15],[-68.6,-13.5]];
const satchel=[...A.westValleyTrail.slice(11),...A.westValleyLoop.slice(1,3)];
function steer(g,x,z,hz){g.run=true;for(let i=0;i<40*hz;i++){const dx=x-g.x,dz=z-g.z,d=Math.hypot(dx,dz);if(d<.40){g.stickX=g.stickY=0;g.run=false;if(!g.air)return;}else{g.stickX=dx/d;g.stickY=dz/d;}g.update(1/hz);}assert.fail('blocked route '+[g.x,g.z,x,z,g.hp,g.air]);}
const snap=g=>({...g,mainCount:g.mainCount,mainComplete:g.mainComplete,enemyMarkers:[],observationQuest:g.observationQuest,northMask:g.northMask,isletVanes:g.isletVanes,eastLanterns:g.eastLanterns});
const markers=g=>M.explorationMarkers(snap(g),M.defaultMapFilters()).filter(m=>m.id.startsWith('amber-'));
const row=g=>J.journalEntries(snap(g)).find(r=>r.id==='amber-camp');
const pin=g=>W.journalWaypoint(snap(g),'amber-camp');
const save=g=>C.encodeProgress({keeper:g.keeperQuest,currency:g.currency,collected:g.collected,main:{complete:g.mainComplete,crystals:g.mainCrystals},amberQuest:g.amberQuest});
for(const p of [AMBER_CAMP,AMBER_SATCHEL]){
 assert(A.westValleyDry(p.x,p.z)&&A.height(p.x,p.z)>.75);
 assert(A.obstacles.every(([x,z,r])=>Math.hypot(x-p.x,z-p.z)>r+.32));
}
for(const raw of [null,undefined,0,{},'bad',true])assert.equal(Q.validateAmberQuest(raw),'hidden');
assert.equal(Q.amberCoins('return'),0);assert.equal(Q.amberCoins('complete'),10);
assert.equal(C.decodeProgress(C.encodeProgress({keeper:'offered',currency:C.freshCurrency(),observation:{stage:'offered',mask:0}})).amberQuest,undefined);
for(const mesh of [Q.amberCamperMesh(),Q.amberSatchelMesh()])assert(mesh.finish().every(Number.isFinite));
for(const hero of [0,1])for(const hz of [20,30,60,120]){
 const g=new Game();g.hero=hero;
 assert(!row(g)&&!markers(g).length&&!pin(g)&&!g.amberAction());
 for(const p of [...road,...spur]){steer(g,...p,hz);assert(g.hp>0&&!g.shoreRecoveryCount);}
 assert.equal(g.amberQuest,'offered');assert.equal(markers(g).length,1);assert.equal(pin(g).id,'amber-camp');assert(g.amberCampNear);
 const before=g.coins,priorMain=g.mainComplete,priorCollected=g.collected;
 g.paused=true;assert(!g.amberAction());g.paused=false;
 assert(g.amberAction());assert.equal(g.amberQuest,'seeking');assert(!g.amberAction());assert.equal(pin(g).id,'amber-satchel');assert.equal(g.coins,before);
 const pre=new Game();pre.restoreProgress(C.decodeProgress(save(g)));assert.equal(pre.amberQuest,'seeking');assert.equal(pre.coins,before);
 for(const p of [...spur.slice(0,1),road.at(-1),...satchel])steer(g,...p,hz);
 assert(g.amberSatchelNear&&g.canAmberAction);
 g.jump();assert(!g.amberAction());for(let i=0;i<2*hz;i++)g.update(1/hz);
 assert(g.amberAction());assert.equal(g.amberQuest,'return');assert.equal(g.coins,before);assert(!g.amberAction());assert.equal(pin(g).id,'amber-camp');assert.equal(row(g).phase,'return');assert.equal(markers(g).length,1);
 const pending=new Game();pending.restoreProgress(C.decodeProgress(save(g)));assert.equal(pending.amberQuest,'return');assert.equal(pending.coins,before);
 for(const p of [...satchel.slice(0,-1).reverse(),road.at(-1),...spur])steer(g,...p,hz);
 assert(g.amberAction());assert.equal(g.amberQuest,'complete');assert.equal(g.coins,before+AMBER_CAMP.reward);assert(!g.amberAction());assert(!pin(g));assert.equal(row(g).phase,'done');
 const after=new Game();after.restoreProgress(C.decodeProgress(save(g)));assert.equal(after.amberQuest,'complete');assert.equal(after.coins,g.coins);
 assert(g.hp===5&&!g.shoreRecoveryCount&&!g.travelCount&&g.collected===priorCollected&&g.mainComplete===priorMain);
 g.respawn();assert.equal(g.amberQuest,'complete');assert.equal(g.coins,before+AMBER_CAMP.reward);
}
console.log('PASS 8 live-spawn Amber camp quests both heroes/four rates; discovered only, explicit accept/pickup/return, pause/air lock, journal/waypoint, partial/full v9 save, once-only coins, legacy save, no recovery/damage/progression.');
