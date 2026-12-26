const assert=require('node:assert/strict');
const path=process.argv[2],{Game}=require(path+'/play.js'),{height,windRuin}=require(path+'/island.js'),{wallFaceZ}=require(path+'/wall-run.js');
const {GLIDE_DRAIN,GLIDE_FALL_SPEED,STAMINA_MAX}=require(path+'/glider.js');
const {DEFAULT_GLIDER_CONTROL,validateGliderControl,nextGliderControl}=require(path+'/glider-control.js');
const {restartWorld}=require(path+'/restart-world.js');
assert.equal(DEFAULT_GLIDER_CONTROL,'hold');
for(const raw of [undefined,null,'','HOLD','Toggle',{},1,true,'toggle '])assert.equal(validateGliderControl(raw),'hold');
assert.equal(validateGliderControl('toggle'),'toggle');assert.equal(nextGliderControl('toggle'),'hold');assert.equal(nextGliderControl('hold'),'toggle');
for(const dt of [1/20,1/30,1/60,1/120])for(const hero of [0,1]){
 const ticks=(g,seconds)=>{for(let i=0;i<Math.ceil(seconds/dt);i++)g.update(dt);};
 const safe=()=>{const g=new Game();g.hero=hero;g.enemies.forEach(e=>e.hp=0);return g;};
 const air=()=>{const g=safe();g.setGliderControl('toggle');g.y=height(g.x,g.z)+23;g.air=true;g.vy=-4;g.update(dt);assert(g.gliderReady);return g;};
 const mode=safe(),before=JSON.stringify([mode.x,mode.y,mode.z,mode.hp,mode.stamina,mode.currency,mode.formationParty,mode.collected]);
 mode.setGliderControl('toggle');assert.equal(mode.gliderControl,'toggle');
 assert.equal(JSON.stringify([mode.x,mode.y,mode.z,mode.hp,mode.stamina,mode.currency,mode.formationParty,mode.collected]),before);
 // Default mode still opens on hold and folds on release (no second press).
 const hold=safe();hold.y+=23;hold.air=true;hold.vy=-4;hold.jumpHeld=true;ticks(hold,.25);assert(hold.gliding);hold.jumpHeld=false;hold.update(dt);assert(!hold.gliding);
 // Toggle mode never opens just because the original ground jump is held.
 const hop=safe();hop.setGliderControl('toggle');hop.keys.add('Space');hop.jump();
 for(let i=0;i<Math.ceil(.7/dt)&&!hop.gliderReady;i++)hop.update(dt);
 assert(hop.gliderReady&&!hop.gliding&&hop.stamina===STAMINA_MAX);
 const jumpAt=hop.jumpAt,vy=hop.vy;hop.keys.delete('Space');hop.jump();assert.equal(hop.jumpAt,jumpAt);assert.equal(hop.vy,vy);
 hop.update(dt);assert(hop.gliding&&hop.vy<0);
 // Long flight remains open without a held contact, using the existing
 // stamina rate and shared pool. The second press folds, not a hop.
 const g=air();const launch=g.jumpAt;g.jump();g.update(dt);assert(g.gliding&&g.vy>=-GLIDE_FALL_SPEED);
 const stamina=g.stamina;ticks(g,1);assert(g.gliding&&Math.abs(g.stamina-(stamina-GLIDE_DRAIN*Math.ceil(1/dt)*dt))<1e-5);
 assert(g.switchHero()&&g.gliding);const shared=g.stamina;g.update(dt);assert(g.stamina<shared);
 const at=g.jumpAt;g.jump();assert(!g.gliding&&g.jumpAt===at&&g.jumpAt===launch);ticks(g,.18);assert(!g.gliding&&g.vy<-GLIDE_FALL_SPEED);
 g.jump();g.update(dt);assert(g.gliding);
 // Dash and attack fold with no automatic reopening when recovery ends.
 g.dash();assert(!g.gliding);ticks(g,.50);assert(!g.gliding&&g.air&&g.gliderReady);g.jump();g.update(dt);
 assert(g.gliding);g.attack();assert(g.plungeActive&&!g.gliding);ticks(g,2);assert(!g.gliding&&!g.air);
 const exhausted=air();exhausted.jump();exhausted.update(dt);exhausted.stamina=.10;exhausted.update(dt);
 assert.equal(exhausted.stamina,0);assert(!exhausted.gliding);ticks(exhausted,8);assert(!exhausted.air&&!exhausted.gliding&&exhausted.stamina>80);
 exhausted.jumpHeld=true;exhausted.jump();ticks(exhausted,.62);assert(!exhausted.gliding);
 // Ground landing buffer and one wall-kick still take precedence.
 const land=safe();land.setGliderControl('toggle');land.air=true;land.y+=.31;land.vy=-5;
 land.jump();assert(land.landingJumpPending);ticks(land,.1);assert(land.air&&land.vy>0&&!land.gliding&&land.jumpAt>=0);
 const wall=safe();wall.setGliderControl('toggle');wall.x=(windRuin.minX+windRuin.maxX)/2;wall.z=wallFaceZ;
 wall.y=height(wall.x,wall.z)+.9;wall.air=true;wall.vy=-.5;
 assert(wall.wallJumpReady);wall.jump();assert(wall.wallJumpUsed&&!wall.gliding&&wall.vy>0);
 const wallJumpAt=wall.wallJumpAt;wall.jump();wall.update(dt);assert.equal(wall.wallJumpAt,wallJumpAt);assert(!wall.gliding);
 const cleared=air();cleared.jump();cleared.update(dt);cleared.clear();ticks(cleared,.2);assert(!cleared.gliding);
 cleared.paused=true;assert(restartWorld(cleared,true));assert.equal(cleared.gliderControl,'toggle');assert(!cleared.gliding&&cleared.stamina===STAMINA_MAX);
}
console.log('PASS optional tap-to-toggle glider at four frame rates and both heroes: default hold, one jump, shared stamina, fold/redeploy, dash/plunge/land/clear/reset, preference validation');
