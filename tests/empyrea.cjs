const assert=require('node:assert/strict');
const {Game}=require(process.argv[2]+'/play.js');
const {WindGeometry}=require(process.argv[2]+'/effects.js');
const {height}=require(process.argv[2]+'/island.js');
for(const rate of [30,60,120]){
 const g=new Game();g.riteEnabled=true;g.hero=1;g.enemies=[];
 const tick=s=>{for(let i=0;i<Math.ceil(s*rate);i++)g.update(1/rate)};
 const fx=k=>g.fxEvents.findLast(e=>e.rite?.type===k);
 for(let i=0;i<4;i++){g.attack();tick(.32);}
 assert.equal(g.rite.gauge,4);assert(fx('beam'));assert.equal(g.charge,3);
 g.riteDashPress();tick(.4);g.riteDashRelease();assert.equal(g.rite.phase,'prayer');assert.equal(g.fxEvents.filter(e=>e.rite?.type==='prayer').length,1);
 tick(.2);assert(g.riteSkill(0));assert(!g.riteSkill(0));assert.equal(g.rite.picks.length,1);tick(.34);assert(g.riteSkill(0));tick(.4);assert(fx('purity'));
 tick(1.3);assert.equal(g.rite.phase,'idle');
 for(let i=0;i<4;i++){g.attack();tick(.32);}
 g.riteDashPress();tick(.4);g.riteDashRelease();tick(.2);g.riteSkill(0);tick(.34);g.riteSkill(1);tick(.4);assert(fx('chaos'));tick(1.3);
 for(let i=0;i<3;i++){assert(g.riteSkill(i));tick(.4);}
 assert(fx('red'));assert(fx('yellow'));assert(fx('blue'));
 g.ultimate();assert.equal(g.rite.phase,'domain');assert.equal(g.charge,0);assert(!g.switchHero());tick(.2);
 for(let i=0;i<3;i++){assert(g.riteSkill(i));tick(.34);}
 assert.equal(fx('oath').rite.strength,3);
 const data=new WindGeometry().build(fx('oath').time+.3,[fx('oath')]);assert(data.length>100);assert(data.every(Number.isFinite));
 tick(1.4);assert(g.switchHero());g.attack();tick(.4);assert(g.fxEvents.some(e=>e.kind==='slash'));tick(1.3);assert(g.switchHero());assert.equal(g.rite.phase,'idle');assert(g.riteActive);
 const h=new Game();h.riteEnabled=true;h.hero=1;h.enemies=[];h.charge=3;h.ultimate();for(let i=0;i<rate*9;i++)h.update(1/rate);assert(h.fxEvents.some(e=>e.rite?.type==='oath'&&e.rite.strength===0));
 const one=new Game();one.riteEnabled=true;one.hero=1;one.enemies=[];one.charge=3;one.ultimate();for(let i=0;i<Math.ceil(.3*rate);i++)one.update(1/rate);assert(one.riteSkill(1));for(let i=0;i<rate*9;i++)one.update(1/rate);assert(one.fxEvents.some(e=>e.rite?.type==='oath'&&e.rite.strength===1));
 const j=new Game();j.riteEnabled=true;j.hero=1;j.enemies=[{x:j.x,z:j.z+2,homeX:j.x,homeZ:j.z+2,hp:3,stun:20,windup:0,cooldown:10,flash:-5,face:0}];j.y=height(j.x,j.z);assert(j.riteSkill(2));assert.equal(j.enemies[0].hp,1);assert.equal(j.enemies[0].stun,2);
}
console.log('Empyrea prototype: 3 frame rates, oath branches, 3 skills, domain amplification, timeout, switching and world mesh passed');
