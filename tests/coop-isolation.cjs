const assert=require('node:assert/strict');
const path=process.argv[2],{Game}=require(path+'/play.js'),{height,crystalPositions}=require(path+'/island.js'),{coinPositions}=require(path+'/currency.js'),{AMBER_CAMP}=require(path+'/amber-camp.js'),{EAST_LANTERNS}=require(path+'/east-lanterns.js');
const make=(hero,coop)=>{const g=new Game(coop);g.hero=hero;g.enemies=[];return g;};
const visit=(g,p)=>{g.x=p.x;g.z=p.z;g.y=g.supportY=height(g.x,g.z);g.air=false;g.vy=0;g.update(.016);};
const progress=g=>JSON.stringify({currency:g.currency,collected:g.collected,keeper:g.keeperQuest,mechanic:g.mechanicQuest,amber:g.amberQuest,lantern:g.eastLanterns,north:g.northQuest,trial:g.trialStatus,combatTrial:g.combatTrialStatus,cache:g.windCacheProgress});
assert.equal(new Game(true).enemies.length,0);assert(new Game().enemies.length>0);
for(const hero of [0,1]){
 const solo=make(hero,false),coop=make(hero,true);solo.keeperQuest=coop.keeperQuest='seeking';const prior=progress(coop);
 for(const p of coinPositions){visit(solo,p);visit(coop,p);}
 assert.equal(solo.currency.ground,(1<<coinPositions.length)-1);assert.equal(progress(coop),prior);
 for(const p of crystalPositions){visit(solo,p);visit(coop,p);}
 assert(solo.collected&1);assert.equal(solo.keeperQuest,'return');assert.equal(progress(coop),prior);
 for(const p of EAST_LANTERNS){visit(solo,p);visit(coop,p);}
 visit(solo,AMBER_CAMP);visit(coop,AMBER_CAMP);assert.equal(solo.amberQuest,'offered');assert(solo.eastLanterns.seen>0);assert.equal(progress(coop),prior);
 coop.clear();coop.respawn();visit(coop,coinPositions[1]);assert.equal(coop.enemies.length,0);assert.equal(progress(coop),prior);assert.equal(coop.coopTraining,true);
 // Actual ordinary movement and sprint remain identical in co-op.
 const a=make(hero,false),b=make(hero,true);for(const g of [a,b]){visit(g,{x:1.7,z:20});g.run=true;g.keys.add('KeyW');}
 for(let i=0;i<24;i++){a.update(1/60);b.update(1/60);}
 for(const key of ['x','y','z','pace','face','hp','stamina','air'])assert.equal(a[key],b[key],key);
}
console.log('PASS both heroes: all 12 solo coins remain collectible, quest crystal/keeper/lantern/amber progression still works solo; co-op ledgers stay byte-exact, no local enemies, normal movement/sprint identical');
