const assert=require('node:assert/strict');
const {ritePrayerChoiceGesture,ritePrayerChoiceLeg}=require(process.argv[2]+'/empyrea.js');
const {Game}=require(process.argv[2]+'/play.js');
const {height}=require(process.argv[2]+'/island.js');
for(const pick of [1,2]){
 for(const age of [-1,0,.30,.6]){const p=ritePrayerChoiceGesture(age,pick);assert(p.weight===0&&p.hover===0&&p.yaw===0&&p.roll===0&&p.head===0);}
 assert.equal(ritePrayerChoiceGesture(.15,pick,0).hover,0);
 const p=ritePrayerChoiceGesture(.15,pick);assert(p.open>.95&&p.hover>.20&&Math.sign(p.yaw)===(pick===1?1:-1));
 const l=ritePrayerChoiceLeg(.15,pick,p.side),r=ritePrayerChoiceLeg(.15,pick,-p.side);assert(l.thigh<0&&r.thigh>0&&r.knee>l.knee);
 let prev=ritePrayerChoiceGesture(0,pick);
 for(let i=1;i<=360;i++){const p=ritePrayerChoiceGesture(i/1200,pick);for(const k of Object.keys(p)){assert(Number.isFinite(p[k]));assert(Math.abs(prev[k]-p[k])<.045,k);}prev=p;}
}
for(const rate of [20,30,60,120]){
 const g=new Game();g.riteEnabled=true;g.hero=1;g.enemies=[];g.x=14;g.z=28;g.y=height(14,28);g.face=0;g.rite.gauge=4;g.hp=3;
 const target={x:22,z:28,homeX:22,homeZ:28,hp:20,stun:20,windup:0,cooldown:10,flash:-5,face:0};g.enemies=[target];
 const tick=t=>{for(let i=0;i<Math.ceil(t*rate);i++){g.update(1/rate);assert.equal(g.x,14);assert.equal(g.z,28);assert(!g.air);}};
 g.riteDashPress();tick(.4);g.riteDashRelease();tick(.2);assert.equal(g.rite.phase,'prayer');
 assert(g.riteSkill(0));assert.equal(target.hp,19);assert.equal(g.hp,4);tick(.33);
 assert(g.riteSkill(0));assert.equal(target.hp,18);assert.equal(g.hp,5);tick(.35);assert.equal(target.hp,16);
}
console.log('PASS ordinary Prayer choice gesture settles before the next pick, mirrored asymmetric legs and free-hand release, exact four-rate remote damage and healing');
