const assert=require('node:assert/strict');
const {villageReturnGuard,villageArrival}=require(process.argv[2]+'/village-return.js');
const {Game}=require(process.argv[2]+'/play.js');
const {height,hubPlaza}=require(process.argv[2]+'/island.js');
const state={paused:true,zone:'mainland',hp:5,blocked:null,grounded:true,challenge:false,x:0,z:20};
assert.equal(villageReturnGuard(state),null);
for(const [change,reason] of [[{paused:false},'pause'],[{hp:0},'dead'],[{zone:'islet'},'zone'],[{challenge:true},'challenge'],[{blocked:'combat'},'combat'],[{blocked:'movement'},'movement'],[{grounded:false},'movement'],[{x:hubPlaza.x,z:hubPlaza.z},'near']]){
 assert.equal(villageReturnGuard({...state,...change}),reason);
}
assert.equal(villageArrival(()=>false),null);
assert.deepEqual(villageArrival(()=>true),{x:hubPlaza.x,z:hubPlaza.z,y:height(hubPlaza.x,hubPlaza.z)});
for(const dt of [1/20,1/30,1/60,1/120])for(const hero of [0,1]){
 const g=new Game();g.hero=hero;
 function walk(x,z){
   for(let i=0;i<Math.ceil(10/dt);i++){
     const dx=x-g.x,dz=z-g.z,d=Math.hypot(dx,dz);if(d<.20&&!g.air)break;
     g.stickX=dx/d;g.stickY=dz/d;g.update(dt);
   }
   g.stickX=g.stickY=0;assert(Math.hypot(g.x-x,g.z-z)<.25);
 }
 walk(-3,18.8);assert(g.talkKeeper());walk(0,20);walk(2,23);
 assert.equal(g.villageReturnBlocked,'pause');assert(!g.returnToVillage());
 g.hp=3;g.stamina=44;g.charge=2;g.skillCooldown=2.3;g.heavyCooldown=.8;g.dashCooldown=.2;g.invulnerable=.1;
 g.yaw=.75;g.pitch=.61;
 g.partyPauseBlock=g.partyBlocked;g.paused=true;g.clear();
 assert.equal(g.villageReturnBlocked,null);
 const ledger=()=>JSON.stringify([g.currency,g.coins,g.collected,g.keeperQuest,g.mechanicQuest,g.mainComplete,g.observationQuest,g.party,g.hero,g.enemies,g.hp,g.stamina,g.charge,g.skillCooldown,g.heavyCooldown,g.dashCooldown,g.invulnerable,g.fxEvents,g.travelZone,g.travelCount,g.shoreRecoveryCount,g.time]);
 const before=ledger();
 assert(g.returnToVillage());
 assert.equal(ledger(),before,'return is transport, not healing or progression');
 assert(Math.hypot(g.x-hubPlaza.x,g.z-hubPlaza.z)<1.9);
 assert.equal(g.villageReturnCount,1);assert(g.villageReturnNotice);
 assert.equal(g.y,height(g.x,g.z));assert.equal(g.supportY,g.y);assert.equal(g.yaw,0);assert.equal(g.pitch,.128);assert.equal(g.face,Math.PI);assert.equal(g.pace,0);assert(!g.air);
 assert.equal(g.villageReturnBlocked,'near');assert(!g.returnToVillage());assert.equal(g.villageReturnCount,1);
 g.paused=false;g.partyPauseBlock=null;const coins=g.coins,hp=g.hp;g.update(dt);assert.equal(g.coins,coins);assert.equal(g.hp,hp);
 const blocked=new Game();blocked.paused=true;blocked.partyPauseBlock='combat';assert.equal(blocked.villageReturnBlocked,'combat');assert(!blocked.returnToVillage());
 blocked.partyPauseBlock='movement';assert.equal(blocked.villageReturnBlocked,'movement');assert(!blocked.returnToVillage());
 blocked.partyPauseBlock=null;blocked.travelZone='islet';assert.equal(blocked.villageReturnBlocked,'zone');assert(!blocked.returnToVillage());
 blocked.travelZone='mainland';blocked.trialStatus='running';assert.equal(blocked.villageReturnBlocked,'challenge');assert(!blocked.returnToVillage());
 blocked.trialStatus='idle';blocked.combatTrialStatus='running';assert.equal(blocked.villageReturnBlocked,'challenge');assert(!blocked.returnToVillage());
 blocked.combatTrialStatus='idle';blocked.windCacheUntil=blocked.time+1;assert.equal(blocked.villageReturnBlocked,'challenge');assert(!blocked.returnToVillage());blocked.windCacheUntil=-5;
 blocked.hp=0;assert.equal(blocked.villageReturnBlocked,'dead');assert(!blocked.returnToVillage());blocked.hp=5;
 blocked.air=true;assert.equal(blocked.villageReturnBlocked,'movement');assert(!blocked.returnToVillage());blocked.air=false;
 blocked.enemies[0].x=hubPlaza.x;blocked.enemies[0].z=hubPlaza.z;
 assert.equal(blocked.villageReturnBlocked,'destination');assert(!blocked.returnToVillage());
 blocked.enemies[0].hp=0;
 blocked.currency.spirits[0]={x:hubPlaza.x,z:hubPlaza.z,taken:false};
 const result=blocked.returnToVillage();
 // Either use a genuinely safe alternate or refuse; never claim an item.
 if(result){assert(Math.hypot(blocked.x-hubPlaza.x,blocked.z-hubPlaza.z)>=1.25);assert(!blocked.currency.spirits[0].taken);}
 else assert.equal(blocked.villageReturnBlocked,'destination');
}
console.log('PASS: voluntary mainland village return, safe destination/loot/enemy guards, all resource/cooldown/world state preservation, no auto retry, both heroes four rates');
