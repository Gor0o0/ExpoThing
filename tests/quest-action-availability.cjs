const assert=require('node:assert/strict');
const dir=process.argv[2];
const {Game}=require(dir+'/play.js');
const {KEEPER,keeperHeight,questCrystalBit}=require(dir+'/quest.js');
const {MECHANIC,mechanicHeight}=require(dir+'/mechanic.js');
for(const hero of [0,1])for(const dt of [1/20,1/30,1/60,1/120])for(const type of ['keeper','mechanic']){
 const g=new Game();g.riteEnabled=true;g.hero=hero;g.enemies=[];
 const isKeeper=type==='keeper',npc=isKeeper?KEEPER:MECHANIC;
 g.x=npc.x;g.y=isKeeper?keeperHeight:mechanicHeight;g.z=npc.z;g.update(dt);
 const available=()=>isKeeper?g.canTalk:g.canTalkMechanic;
 const talk=()=>isKeeper?g.talkKeeper():g.talkMechanic();
 const stage=()=>isKeeper?g.keeperQuest:g.mechanicQuest;
 assert.equal(stage(),'offered');assert(available());assert(talk());assert.equal(stage(),'seeking');
 const initial=JSON.stringify(g),coins=g.coins;
 assert(!available());for(let i=0;i<5;i++)assert(!talk());assert.equal(JSON.stringify(g),initial);
 if(isKeeper)g.collected|=questCrystalBit;else g.stationActive=true;
 // A previously achieved objective may be recognized by interaction before
 // the next update, preserving original progression and no reward yet.
 assert(available());g.update(dt);assert.equal(stage(),'return');assert.equal(g.coins,coins);
 assert(available());g.paused=true;assert(!available()&&!talk());g.paused=false;
 assert(available());assert(talk());assert.equal(stage(),'complete');assert.equal(g.coins,coins+npc.reward);
 assert(!available());assert(!talk());assert.equal(g.coins,coins+npc.reward);
 // Re-enter with objective already fulfilled: acceptance still goes to return.
 const pre=new Game();pre.riteEnabled=true;pre.hero=hero;pre.enemies=[];pre.x=npc.x;pre.y=isKeeper?keeperHeight:mechanicHeight;pre.z=npc.z;
 if(isKeeper){pre.collected|=questCrystalBit;assert(pre.canTalk&&pre.talkKeeper()&&pre.keeperQuest==='return');}else{pre.stationActive=true;assert(pre.canTalkMechanic&&pre.talkMechanic()&&pre.mechanicQuest==='return');}
 assert.equal(pre.coins,0);
}
console.log('PASS keeper/mechanic offer and ready only, passive seeking has no action or change; exact rewards, pre-accomplished objectives, two heroes/four rates');
