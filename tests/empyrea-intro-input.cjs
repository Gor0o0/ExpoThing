const assert=require('node:assert/strict');
const {Game}=require(process.argv[2]+'/play.js');
const {height}=require(process.argv[2]+'/island.js');
function init(){const g=new Game();g.riteEnabled=true;g.hero=1;g.enemies=[];g.charge=3;g.x=14;g.z=28;g.y=height(g.x,g.z);g.face=0;g.yaw=0;return g;}
for(const rate of [20,30,60,120]){
 const dt=1/rate,g=init();
 const tick=t=>{for(let i=0;i<Math.ceil(t*rate);i++)g.update(dt)};
 const enemy={x:14,z:30,homeX:14,homeZ:30,hp:3,stun:20,windup:0,cooldown:10,flash:-5,face:0};g.enemies=[enemy];
 g.ultimate();g.update(dt);assert(g.time<.18);
 assert(g.riteSkill(0));assert.equal(g.rite.introChoice,0);assert.equal(g.rite.picks.length,0);assert.equal(enemy.hp,3);
 assert(!g.riteSkill(2));assert.equal(g.rite.introChoice,0);
 const ready=g.rite.next;
 while(g.time+dt<ready-1e-8){g.update(dt);assert.equal(g.rite.picks.length,0);assert.equal(enemy.hp,3);}
 while(g.time<ready)g.update(dt);
 assert.deepEqual(g.rite.picks,[0]);assert.equal(g.rite.introChoice,null);
 assert.equal(g.fxEvents.filter(e=>e.rite?.type==='ripple').length,1);const first=g.fxEvents.find(e=>e.rite?.type==='ripple');assert(first&&first.time>=ready&&first.time-ready<=dt+1e-7);assert.equal(enemy.hp,2);
 assert.equal(g.charge,0);assert(!g.riteSkill(0));tick(.31);assert(g.riteSkill(1));assert.deepEqual(g.rite.picks,[0,1]);tick(.31);assert(g.riteSkill(2));tick(.35);
 assert(g.fxEvents.some(e=>e.rite?.type==='oath'&&e.rite.strength===3));assert.equal(g.fxEvents.filter(e=>e.rite?.type==='oath').length,1);
 // Clear/blur prevents a stale opening command firing after resume.
 const p=init();p.ultimate();assert(p.riteSkill(2));p.clear();assert.equal(p.rite.introChoice,null);p.paused=true;p.update(.05);p.paused=false;
 for(let i=0;i<rate;i++)p.update(dt);assert.equal(p.rite.picks.length,0);assert(p.riteSkill(1));assert.deepEqual(p.rite.picks,[1]);
 // Reset clears intent, and no new domain queues a previous activation's pick.
 const r=init();r.ultimate();assert(r.riteSkill(2));r.rite.reset();r.charge=3;r.ultimate();assert.equal(r.rite.introChoice,null);for(let i=0;i<rate;i++)r.update(dt);assert.equal(r.rite.picks.length,0);
 // Non-domain early picks are still deliberately rejected (no new buffering).
 const prayer=init();prayer.rite.gauge=4;prayer.riteDashPress();for(let i=0;i<Math.ceil(.35*rate);i++)prayer.update(dt);prayer.riteDashRelease();assert.equal(prayer.rite.phase,'prayer');assert(!prayer.riteSkill(0));
}
console.log('PASS single early domain choice buffered at original .18s, once-only damage, duplicate rejection, all three choices, clear/pause/reset and unchanged Prayer at 4 rates');
