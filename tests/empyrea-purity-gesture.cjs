const assert=require('node:assert/strict');
const {ritePurityGesture,ritePurityLeg,drawRite}=require(process.argv[2]+'/empyrea.js');
const {Game}=require(process.argv[2]+'/play.js');
const {height}=require(process.argv[2]+'/island.js');
for(const age of [-1,0,.99,1.5]){const p=ritePurityGesture(age);assert.equal(p.weight,0);assert.equal(p.hover,0);}
assert.equal(ritePurityGesture(.35,0).hover,0);const open=ritePurityGesture(.35);assert(open.weight>.99&&open.hover>.30&&open.lean<-.2&&Math.abs(open.head)>.18);
const left=ritePurityLeg(.35,-1),right=ritePurityLeg(.35,1);assert(left.knee<.12&&right.knee>.71&&left.thigh<0&&right.thigh>0);assert(left.roll>0&&right.roll<0);
let last=ritePurityGesture(0),lastL=ritePurityLeg(0,-1),lastR=ritePurityLeg(0,1);
for(let i=1;i<=180;i++){
 const t=i/180,p=ritePurityGesture(t),l=ritePurityLeg(t,-1),r=ritePurityLeg(t,1);
 for(const [a,b] of [[p,last],[l,lastL],[r,lastR]])for(const key of Object.keys(a)){assert(Number.isFinite(a[key]));assert(Math.abs(a[key]-b[key])<.08,key);}
 last=p;lastL=l;lastR=r;
}
assert(typeof drawRite==='function');
for(const rate of [20,30,60,120]){
 const g=new Game();g.riteEnabled=true;g.hero=1;g.enemies=[];g.x=14;g.z=28;g.y=height(14,28);g.face=0;g.rite.gauge=4;
 const target={x:22,z:28,homeX:22,homeZ:28,hp:20,stun:20,windup:0,cooldown:10,flash:-5,face:0};g.enemies=[target];
 const tick=t=>{for(let i=0;i<Math.ceil(t*rate);i++)g.update(1/rate);};
 g.riteDashPress();tick(.4);g.riteDashRelease();tick(.2);g.riteSkill(0);tick(.35);g.riteSkill(0);tick(.35);
 const f=g.fxEvents.find(x=>x.rite?.type==='purity');assert(f&&f.x===22&&f.z===28);assert.equal(target.hp,16);assert.equal(g.x,14);assert.equal(g.z,28);assert(!g.air);tick(.6);assert.equal(target.hp,16);assert(!g.air);
}
console.log('PASS distinct raised Purity gesture and paired leg poses, continuous bounded visual lift, movement guard, remote 2-choice hit exactly once at four rates');
