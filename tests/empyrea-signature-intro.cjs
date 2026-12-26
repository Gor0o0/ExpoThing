const assert=require('node:assert/strict');
const {riteSignatureIntro,ritePalmGlyph,riteSkyBeat}=require(process.argv[2]+'/empyrea.js');
const {Game}=require(process.argv[2]+'/play.js');
for(let i=-20;i<150;i++){const c=riteSignatureIntro(i/100);assert(c.shot>=0&&c.shot<=1&&c.palm>=0&&c.palm<=1);}
assert.deepEqual(riteSignatureIntro(0),{shot:0,palm:0});assert.deepEqual(riteSignatureIntro(.8),{shot:0,palm:0});
assert(riteSignatureIntro(.30).shot>.99&&riteSignatureIntro(.30).palm>.99);
const mesh=ritePalmGlyph().finish();assert(mesh.every(Number.isFinite));assert(mesh.length/7>0&&mesh.length/7<4000,mesh.length/7);
assert.equal(riteSkyBeat('oath',1).red,0);
for(const rate of [20,30,60,120]){
 const g=new Game();g.riteEnabled=true;g.hero=1;g.enemies=[];g.charge=3;
 const tick=t=>{for(let i=0;i<Math.ceil(t*rate);i++)g.update(1/rate);};
 g.ultimate();assert.equal(g.rite.phase,'domain');assert.equal(g.charge,0);
 tick(.20);assert(g.riteSkill(0));assert.equal(g.rite.picks.length,1);assert(!g.riteSkill(0));
 tick(.31);assert(g.riteSkill(1));assert.equal(g.rite.picks.length,2);
 tick(.31);assert(g.riteSkill(2));assert.equal(g.rite.picks.length,3);
 tick(.35);assert(g.fxEvents.some(e=>e.rite?.type==='oath'&&e.rite.strength===3));
 assert.equal(g.fxEvents.filter(e=>e.rite?.type==='oath').length,1);
}
console.log('PASS isolated signature intro envelopes, finite original palm geometry, immediate three-pick domain controls at 4 rates and unchanged sky cutoff');
