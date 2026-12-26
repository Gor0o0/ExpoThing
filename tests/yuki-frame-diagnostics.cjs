const assert=require('node:assert/strict');
const path=process.argv[2],{Game}=require(path+'/play.js');
const {FrameMeter,frameActivity,LISSA_FRAME_ACTIVITIES,YUKI_FRAME_ACTIVITIES,FRAME_ACTIVITIES}=require(path+'/performance.js');
const {effectLifetime}=require(path+'/effects.js');
const game=(hero=1)=>{const g=new Game();g.riteEnabled=true;g.hero=hero;g.enemies=[];return g;};
const advance=(g,dt,seconds)=>{for(let i=0;i<Math.ceil(seconds/dt);i++)g.update(dt);};
assert.equal(LISSA_FRAME_ACTIVITIES.length,6);assert.equal(YUKI_FRAME_ACTIVITIES.length,8);assert.equal(new Set(FRAME_ACTIVITIES).size,14);
for(const dt of [.05,1/30,1/60,1/120]){
 const normal=game();assert.equal(frameActivity(normal),'yuki-exploration');normal.attack();
 assert(normal.fxEvents.some(e=>e.rite?.type==='beam'));
 assert.equal(frameActivity({...normal,riteActive:false}),'exploration','old classifier mislabels Yuki beam');
 assert.equal(frameActivity(normal),'yuki-normal');advance(normal,dt,1.3);assert.equal(frameActivity(normal),'yuki-exploration');
 for(const [color,label] of [[0,'yuki-red'],[1,'yuki-yellow'],[2,'yuki-blue']]){
  const g=game();assert(g.riteSkill(color));assert.equal(frameActivity(g),label);
  const event=g.fxEvents.find(e=>e.rite);assert(event);
  advance(g,dt,effectLifetime(event)*.7);assert.equal(frameActivity(g),label);
  advance(g,dt,effectLifetime(event));assert.equal(frameActivity(g),'yuki-exploration');
  g.rite.cooldowns[color]=g.time+10;assert.equal(frameActivity(g),'yuki-exploration','cooldown itself not an active render');
 }
 const mixed=game();assert(mixed.riteSkill(0));advance(mixed,dt,.3);assert(mixed.riteSkill(1));
 assert.equal(frameActivity(mixed),'yuki-mixed');advance(mixed,dt,1.6);assert.equal(frameActivity(mixed),'yuki-exploration');
 const prayer=game();prayer.rite.gauge=4;assert(prayer.riteDashPress('keyboard'));advance(prayer,dt,.5);
 assert.equal(prayer.rite.phase,'prayer');assert.equal(frameActivity(prayer),'yuki-prayer');prayer.riteDashRelease('keyboard');
 advance(prayer,dt,.3);assert(prayer.riteSkill(0));advance(prayer,dt,.4);assert(prayer.riteSkill(0));
 advance(prayer,dt,.4);assert.equal(prayer.rite.phase,'finish');assert.equal(frameActivity(prayer),'yuki-prayer');advance(prayer,dt,2.1);assert.equal(frameActivity(prayer),'yuki-exploration');
 const domain=game();domain.charge=3;domain.ultimate();assert.equal(domain.rite.phase,'domain');assert.equal(frameActivity(domain),'yuki-domain');
 for(const c of [0,1,2]){advance(domain,dt,.4);assert(domain.riteSkill(c));assert.equal(frameActivity(domain),'yuki-domain');}
 advance(domain,dt,.4);assert.equal(domain.rite.phase,'finish');assert.equal(frameActivity(domain),'yuki-domain');
 advance(domain,dt,2.8);assert.equal(frameActivity(domain),'yuki-exploration');
 const lissa=game(0);lissa.attack();assert.equal(frameActivity(lissa),'normal');
 let switched=false;for(let i=0;i<Math.ceil(1.2/dt);i++){lissa.update(dt);if(lissa.attackLeft<=0&&lissa.fxEvents.some(e=>e.kind==='slash'&&lissa.time-e.time<effectLifetime(e))){assert(lissa.switchHero());assert.equal(frameActivity(lissa),'yuki-mixed');switched=true;break;}}
 assert(switched,'old Lissa FX overlaps new hero');advance(lissa,dt,2);assert.equal(frameActivity(lissa),'yuki-exploration');
 assert(lissa.riteSkill(2));assert.equal(frameActivity(lissa),'yuki-blue');assert(lissa.switchHero());assert.equal(frameActivity(lissa),'exploration','switch clears Yuki FX as before');
}
const m=new FrameMeter();m.frame(0,'normal');m.frame(16,'yuki-normal');m.frame(48,'yuki-red');m.frame(112,'yuki-domain');
const stats=m.activityStats();assert.equal(stats.normal.count,1);assert.equal(stats['yuki-normal'].p95,32);assert.equal(stats['yuki-red'].slow,1);
m.pause();m.frame(10000,'yuki-domain');assert.deepEqual(m.activityStats(),stats);m.frame(10017,'yuki-prayer');assert.equal(m.activityStats()['yuki-domain'].count,1);m.reset();assert.deepEqual(m.activityStats(),{});
console.log('PASS actual both hero Game actions at 4 rates, old Yuki mislabel, effect tails/mixed/ritual/lingering switch, independent pause/reset stats');
