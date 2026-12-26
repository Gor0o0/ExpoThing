const assert=require('node:assert/strict');
const {riteChaosGesture,riteChaosLeg}=require(process.argv[2]+'/empyrea.js');
const {Game}=require(process.argv[2]+'/play.js');
const {height}=require(process.argv[2]+'/island.js');
for(const age of [-1,0,1.02,1.5]){const p=riteChaosGesture(age);assert(Math.abs(p.weight)<1e-8);assert(Math.abs(p.hover)<1e-8);}
assert.equal(riteChaosGesture(.22,0).hover,0);
const gather=riteChaosGesture(.14),sweep=riteChaosGesture(.40),recoil=riteChaosGesture(.67);
assert(gather.gather>.99&&gather.lean<-.15&&gather.yaw<-.3);
assert(sweep.sweep>.99&&sweep.lean>.35&&sweep.roll<-.15);
assert(recoil.recoil>.99&&recoil.hover<0);
const a=riteChaosLeg(.4,-1),b=riteChaosLeg(.4,1);assert(a.thigh<-.6&&b.thigh>.4&&b.knee>.7);
let last=riteChaosGesture(0),lastL=riteChaosLeg(0,-1),lastR=riteChaosLeg(0,1);
for(let i=1;i<=360;i++){const t=i/240,p=riteChaosGesture(t),l=riteChaosLeg(t,-1),r=riteChaosLeg(t,1);for(const [a,b] of [[p,last],[l,lastL],[r,lastR]])for(const key of Object.keys(a)){assert(Number.isFinite(a[key]));assert(Math.abs(a[key]-b[key])<.08,key);}last=p;lastL=l;lastR=r;}
for(const rate of [20,30,60,120]){const g=new Game();g.riteEnabled=true;g.hero=1;g.enemies=[];g.x=14;g.z=28;g.y=height(14,28);g.supportY=g.y;g.face=0;g.rite.gauge=4;const e={x:22,z:28,homeX:22,homeZ:28,hp:20,stun:20,windup:0,cooldown:10,flash:-5,face:0};g.enemies=[e];const tick=s=>{for(let i=0;i<Math.ceil(s*rate);i++)g.update(1/rate);};assert(g.riteDashPress());tick(.57);g.riteDashRelease();assert.equal(g.rite.phase,'prayer');assert(g.riteSkill(0));tick(.34);assert(g.riteSkill(2));tick(.34);assert.equal(g.rite.phase,'finish');assert.equal(e.hp,16);const f=g.fxEvents.find(x=>x.rite?.type==='chaos');assert(f.x===22&&f.z===28);tick(1.4);assert.equal(e.hp,16);assert.equal(g.rite.phase,'idle');assert.equal(g.x,14);assert.equal(g.z,28);assert(!g.air);}
console.log('PASS distinct Chaos recoil and free-palm sweep, continuous zero endpoints, remote damage and unchanged physical state at 20/30/60/120fps');
