const assert=require('node:assert/strict');
const {Game}=require(process.argv[2]+'/play.js');
const {restartWorld}=require(process.argv[2]+'/restart-world.js');
const {freshCurrency}=require(process.argv[2]+'/currency.js');
for(const dt of [1/20,1/30,1/60,1/120])for(const hero of [0,1]){
 const g=new Game();g.hero=hero;
 g.quality=hero?'balanced':'high';
 const party=g.formationParty;
 g.update(dt);
 g.keeperQuest='complete';g.collected|=1;g.currency={...g.currency,ground:1};
 g.trialCompleted=true;g.trialBestTenths=45;g.stationActive=true;g.mechanicQuest='complete';
 g.observationQuest='complete';g.observationMask=3;g.hp=3;g.stamina=44;
 const live=JSON.stringify(g);
 assert(!restartWorld(g,true));assert.equal(JSON.stringify(g),live);
 g.paused=true;const original=JSON.stringify(g);
 for(const confirmation of [false,null,undefined,0,1,'true']){assert(!restartWorld(g,confirmation));assert.equal(JSON.stringify(g),original);}
 assert(restartWorld(g,true));assert(!g.paused);assert.equal(g.hp,5);
 assert.equal(g.quality,hero?'balanced':'high');assert.deepEqual(g.formationParty,party);
 assert.deepEqual(g.currency,freshCurrency());assert.equal(g.collected,0);assert.equal(g.coins,0);
 assert.equal(g.keeperQuest,'offered');assert.equal(g.mechanicQuest,'offered');assert(!g.stationActive);
 assert.equal(g.observationQuest,'offered');assert.equal(g.observationMask,0);assert(!g.trialCompleted);assert.equal(g.trialBestTenths,0);
 const fresh=JSON.stringify(g);assert(!restartWorld(g,true));assert.equal(JSON.stringify(g),fresh,'repeated confirmation while resumed cannot reset again');
}
console.log('PASS explicit restart guard, no mutation on refusal, fresh world and retained graphics/party, duplicate confirm guard, both heroes four rates');
