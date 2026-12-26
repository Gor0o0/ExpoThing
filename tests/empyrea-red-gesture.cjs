const assert=require('node:assert/strict');
const {riteRedGesture,riteRedLeg}=require(process.argv[2]+'/empyrea.js');
const {Game}=require(process.argv[2]+'/play.js');
const {height}=require(process.argv[2]+'/island.js');
for(const age of [-1,0,.82,1.4]){const p=riteRedGesture(age);assert(Math.abs(p.weight)<1e-8);assert(Math.abs(p.hover)<1e-8);}
assert.equal(riteRedGesture(.22,0).hover,0);
const up=riteRedGesture(.23),down=riteRedGesture(.56);
assert(up.raise>.99&&up.hover>.2&&up.lean<0);assert(down.bow>.99&&down.hover<-.12&&down.lean>.35);
assert(riteRedLeg(.56,1).knee>riteRedLeg(.23,1).knee+.5);
let last=riteRedGesture(0),lastL=riteRedLeg(0,-1),lastR=riteRedLeg(0,1);
for(let i=1;i<=240;i++){const t=i/240,p=riteRedGesture(t),l=riteRedLeg(t,-1),r=riteRedLeg(t,1);for(const [a,b] of [[p,last],[l,lastL],[r,lastR]])for(const key of Object.keys(a)){assert(Number.isFinite(a[key]));assert(Math.abs(a[key]-b[key])<.08,key);}last=p;lastL=l;lastR=r;}
for(const rate of [20,30,60,120]){const g=new Game();g.riteEnabled=true;g.hero=1;g.enemies=[];g.x=14;g.z=28;g.y=height(14,28);g.face=0;const e={x:22,z:28,homeX:22,homeZ:28,hp:20,stun:20,windup:0,cooldown:10,flash:-5,face:0};g.enemies=[e];assert(g.riteSkill(0));assert.equal(e.hp,18);const f=g.fxEvents.find(x=>x.rite?.type==='red');assert(f.x===22&&f.z===28);for(let i=0;i<Math.ceil(1.4*rate);i++){g.update(1/rate);assert.equal(g.x,14);assert.equal(g.z,28);assert(!g.air);}assert.equal(e.hp,18);assert.equal(g.rite.gauge,1);}
console.log('PASS Red raised staff and free-palm opening, kneeling bow, stationary ornamental pose with zero endpoints and medium-range damage once at four rates');
