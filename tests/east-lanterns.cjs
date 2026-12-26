const assert=require('node:assert/strict'),path=process.argv[2];
const A=require(path+'/island.js'),L=require(path+'/east-lanterns.js'),C=require(path+'/currency.js'),M=require(path+'/exploration-map.js'),O=require(path+'/exploration-overview.js'),W=require(path+'/waypoint.js'),{Game}=require(path+'/play.js');
const {EAST_LANTERNS,EAST_LANTERN_ALL,EAST_LANTERN_REWARD}=L;
const clean=L.validateEastLanterns(undefined);
assert.deepEqual(clean,{seen:0,lit:0});
assert.deepEqual(L.validateEastLanterns({seen:1,lit:7}),{seen:1,lit:1});
assert.deepEqual(L.validateEastLanterns({seen:99,lit:7}),clean);
assert.deepEqual(L.validateEastLanterns({seen:7,lit:'7'}),{seen:7,lit:0});
assert.equal(L.eastLanternCoins({seen:0,lit:7}),0);
assert.equal(L.eastLanternCoins({seen:7,lit:7}),6);
const legacy=C.encodeProgress({keeper:'offered',currency:C.freshCurrency(),observation:{stage:'offered',mask:0}});
assert.equal(JSON.parse(legacy).v,9);assert.equal(C.decodeProgress(legacy).eastLanterns,undefined);
const snapshot=g=>({...g,mainComplete:g.mainComplete,enemyMarkers:[],observationQuest:g.observationQuest,northMask:g.northMask,isletVanes:g.isletVanes,eastLanterns:g.eastLanterns});
const markers=g=>M.explorationMarkers(snapshot(g),M.defaultMapFilters()).filter(m=>m.kind==='east-lantern');
const row=g=>O.knownActivities(snapshot(g),'mainland').find(r=>r.id==='east-lantern');
for(const [i,p] of EAST_LANTERNS.entries()){
 assert(A.eastRangeDry(p.x,p.z)&&A.height(p.x,p.z)>2.6);
 assert(A.obstacles.every(([x,z,r])=>Math.hypot(p.x-x,p.z-z)>r+1.55));
 assert.equal(L.eastLanternNearby(p.x,A.height(p.x,p.z),p.z),i);
 // Ground relief is shallow and wholly on dry terrain; no new collider.
 for(let k=0;k<8;k++){const a=k*Math.PI/4,x=p.x+.49*Math.sin(a),z=p.z+.49*Math.cos(a);
  assert(A.eastRangeDry(x,z));assert(Math.abs(A.height(x,z)-A.height(p.x,p.z))<.32);}
}
const mesh=[L.eastLanternMesh(false).finish(),L.eastLanternMesh(true).finish()];
assert(mesh.every(m=>m.length%21===0&&m.length/7<400&&m.every(Number.isFinite)));
assert.equal(mesh[0].length,mesh[1].length);assert(mesh[0].some((v,i)=>i%7>=3&&i%7<=5&&v!==mesh[1][i]));
for(let i=0;i<mesh[0].length;i+=7)for(let k=0;k<3;k++)assert.equal(mesh[0][i+k],mesh[1][i+k]);
assert.equal(L.lightEastLantern(clean,-1),clean);
assert.equal(L.discoverEastLanterns(clean,0,3,20),clean);
const road=[[0,16],[0,8],[0,0],[8,-8],[13,-11],[16,-11],[20,-11],[24,-14],...A.cottageTrail,...A.coveLinkTrail.slice(1,4),...A.limestoneNeedleTrail,...A.limestoneNeedleReturn.slice(1,12),...A.eastRangeTrail.slice(0,8)];
function steer(g,x,z,hz){g.run=true;for(let i=0;i<40*hz;i++){const dx=x-g.x,dz=z-g.z,d=Math.hypot(dx,dz);if(d<.40){g.stickX=g.stickY=0;g.run=false;if(!g.air)return;}else{g.stickX=dx/d;g.stickY=dz/d;}g.update(1/hz);}assert.fail('blocked route '+[g.x,g.z,x,z,g.hp,g.air]);}
for(const hero of [0,1])for(const hz of [20,30,60,120]){
 const g=new Game();g.hero=hero;
 assert(!row(g)&&markers(g).length===0&&!g.lightPathLantern(),'undiscovered no index leak');
 for(const p of road){steer(g,...p,hz);assert(g.hp>0&&!g.shoreRecoveryCount);}
 assert.deepEqual(g.eastLanterns,clean);const before=g.coins,priorCollected=g.collected,priorMain=g.mainComplete;
 const first=EAST_LANTERNS[0];steer(g,first.x,first.z,hz);
 assert.deepEqual(g.eastLanterns,{seen:1,lit:0});assert.equal(g.coins,before);
 assert.equal(markers(g).length,1);assert.equal(row(g).status,'0/3');assert.equal(row(g).target.id,'east-lantern-0');
 assert.equal(W.waypointLabel(row(g).target),first.name);
 g.paused=true;assert(!g.lightPathLantern());g.paused=false;
 g.jump();assert(!g.lightPathLantern());for(let i=0;i<hz*2;i++)g.update(1/hz);
 assert(g.canLightEastLantern&&g.lightPathLantern());assert(!g.lightPathLantern());
 assert.deepEqual(g.eastLanterns,{seen:1,lit:1});assert.equal(g.coins,before);assert.equal(row(g).status,'1/3');assert.equal(row(g).target,null);
 const encoded=C.encodeProgress({keeper:g.keeperQuest,currency:g.currency,collected:g.collected,main:{complete:g.mainComplete,crystals:g.mainCrystals},eastLanterns:g.eastLanterns});
 const restored=new Game();restored.restoreProgress(C.decodeProgress(encoded));
 assert.deepEqual(restored.eastLanterns,g.eastLanterns);assert.equal(restored.coins,before);
 // Deliberately use both different visit orders; not an NPC/task chain.
 for(const i of hero===0?[2,1]:[1,2]){
  const p=EAST_LANTERNS[i];steer(g,p.x,p.z,hz);assert(g.hp>0&&!g.shoreRecoveryCount);
  assert(g.eastLanterns.seen&(1<<i));assert(g.canLightEastLantern&&g.lightPathLantern());
  assert(!g.lightPathLantern(),'only one activation per light');
  if(g.eastLanterns.lit!==EAST_LANTERN_ALL)assert.equal(g.coins,before);
 }
 assert.deepEqual(g.eastLanterns,{seen:7,lit:7});assert.equal(g.coins,before+EAST_LANTERN_REWARD);
 assert.equal(g.collected,priorCollected);assert.equal(g.mainComplete,priorMain);assert.equal(g.travelCount,0);
 assert.equal(row(g).status,'Зажжены · 3/3');assert.equal(row(g).target,null);
 assert(markers(g).every(m=>m.state==='done'));
 assert(!O.knownActivities(snapshot(g),'islet').some(r=>r.id==='east-lantern'));
 const done=C.encodeProgress({keeper:g.keeperQuest,currency:g.currency,collected:g.collected,main:{complete:g.mainComplete,crystals:g.mainCrystals},eastLanterns:g.eastLanterns});
 const reload=new Game();reload.restoreProgress(C.decodeProgress(done));assert.deepEqual(reload.eastLanterns,g.eastLanterns);assert.equal(reload.coins,g.coins);
 g.respawn();assert.deepEqual(g.eastLanterns,{seen:7,lit:7});assert.equal(g.coins,before+6);
}
console.log('PASS three optional path lights: eight actual live-spawn trips, any visit order, explicit grounded activation, revealed-only map/waypoint, partial/full v9 save, once-only coins, legacy unchanged, both hero/rate variants.');
