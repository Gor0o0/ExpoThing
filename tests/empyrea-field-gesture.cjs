const assert=require('node:assert/strict');
const {riteFieldGesture,riteFieldLeg,drawRite}=require(process.argv[2]+'/empyrea.js');
const {Game}=require(process.argv[2]+'/play.js');
const {height}=require(process.argv[2]+'/island.js');
for(const age of [-1,0,.7,1.4]){const p=riteFieldGesture(age);assert.equal(p.weight,0);assert.equal(p.hover,0);}
assert.equal(riteFieldGesture(.22,0).hover,0);
const up=riteFieldGesture(.13),release=riteFieldGesture(.40);
assert(up.gather>.9&&up.hover>.22&&up.yaw<-.1);
assert(release.sweep>.9&&release.yaw>.1&&release.hover>.10);
const left=riteFieldLeg(.2,-1),right=riteFieldLeg(.2,1);assert(left.knee>right.knee&&left.thigh>0&&right.thigh<0);
let last=riteFieldGesture(0),lastL=riteFieldLeg(0,-1),lastR=riteFieldLeg(0,1);
for(let i=1;i<=240;i++){
 const t=i/240,p=riteFieldGesture(t),l=riteFieldLeg(t,-1),r=riteFieldLeg(t,1);
 for(const [a,b] of [[p,last],[l,lastL],[r,lastR]])for(const key of Object.keys(a)){assert(Number.isFinite(a[key]));assert(Math.abs(a[key]-b[key])<.08,key);}
 last=p;lastL=l;lastR=r;
}
assert(typeof drawRite==='function');
for(const rate of [20,30,60,120]){
 const g=new Game();g.riteEnabled=true;g.hero=1;g.enemies=[];g.x=14;g.z=28;g.y=height(14,28);g.face=0;
 const e={x:22,z:28,homeX:22,homeZ:28,hp:20,stun:20,windup:0,cooldown:10,flash:-5,face:0};g.enemies=[e];
 assert(g.riteSkill(2));assert.equal(e.hp,18);assert.equal(e.stun,2);
 const f=g.fxEvents.find(x=>x.rite?.type==='blue');assert(f.x===22&&f.z===28);
 for(let i=0;i<Math.ceil(1.4*rate);i++){g.update(1/rate);assert.equal(g.x,14);assert.equal(g.z,28);assert(!g.air);}
 assert.equal(e.hp,18);assert.equal(g.rite.gauge,1);
}
console.log('PASS distinct Blue staff lift and free-palm release, paired hover legs, continuous bounded pose, remote 2 damage/stun once at four rates');
