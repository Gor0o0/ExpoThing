const assert=require('node:assert/strict');
const path=process.argv[2],{Game}=require(path+'/play.js');
const {AttackInputOwnership}=require(path+'/attack-input-ownership.js');
// Old UI called press/release unconditionally from key AND touch handlers.
const old=new Game();old.riteEnabled=true;old.pressAttack();assert(old.attackHeld&&!old.attackQueued);
old.pressAttack();assert(old.attackQueued,'old duplicate physical source queued unwanted combo');
old.releaseAttack();assert(!old.attackHeld,'old secondary release cancels primary');
for(const hero of [0,1])for(const dt of [.05,1/30,1/60,1/120])for(const [first,second] of [['keyboard',1],[1,'keyboard'],[1,2]]){
 const g=new Game();g.riteEnabled=true;g.hero=hero;
 const owner=new AttackInputOwnership();
 function press(id){if(!owner.begin(id,g.attackHeld))return false;g.pressAttack();return true;}
 function release(id){if(!owner.end(id))return false;g.releaseAttack();return true;}
 assert(press(first));assert(g.attackHeld&&owner.active());
 const state=JSON.stringify(g);
 assert(!press(second));assert(!release(second));assert.equal(JSON.stringify(g),state);
 // Lissa keeps charging through secondary release; Yuki no extra beam.
 for(let i=0;i<Math.ceil(.4/dt);i++)g.update(dt);
 assert(g.attackHeld);if(hero===0)assert(g.heavyHoldSpent); 
 assert(release(first));assert(!g.attackHeld&&!owner.active());
 assert(!release(second));assert(press(second));assert(g.attackHeld);assert(release(second));
 assert(press(first));owner.clear();g.clear();assert(!release(first));assert(!g.attackHeld);
 // Recovery may reset the simulation before UI handles the physical up.
 assert(press(first));g.clear();assert(press(second));assert(!release(first));assert(g.attackHeld);assert(release(second));
}
console.log('PASS old duplicate/release regression confirmed; 24 both-hero/rate/source orders, Lissa heavy hold and Yuki unchanged, recovery/clear/stale release');
