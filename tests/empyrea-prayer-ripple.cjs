const assert=require('node:assert/strict');
const {drawRite,ritePrayerRippleCue}=require(process.argv[2]+'/empyrea.js');
const {Mesh}=require(process.argv[2]+'/mesh.js');
const {Game}=require(process.argv[2]+'/play.js');
const {height}=require(process.argv[2]+'/island.js');
let peak=0,sum=0;
for(const color of [0,1,2])for(let i=0;i<=85;i++){
 const age=i/100,c=ritePrayerRippleCue(age),m=new Mesh();
 assert(Object.values(c).every(x=>Number.isFinite(x)&&x>=0&&x<=1));
 drawRite(m,{id:5,x:22,y:3,z:28,angle:Math.PI/2,rite:{type:'ripple',strength:1,color}},age);
 const data=m.finish();assert(data.every(Number.isFinite));peak=Math.max(peak,data.length/7);sum+=data.length/7;
 for(let j=0;j<data.length;j+=7)assert(Math.hypot(data[j]-22,data[j+2]-28)<4.25&&data[j+1]>=2.55&&data[j+1]<6.55);
 if(i===85)assert.equal(data.length,0);
}
assert(peak>3000&&peak<9000,peak);
for(const rate of [20,30,60,120]){
 const g=new Game();g.riteEnabled=true;g.hero=1;g.enemies=[];g.x=14;g.z=28;g.y=height(14,28);g.face=0;g.rite.gauge=4;g.hp=3;
 const target={x:22,z:28,homeX:22,homeZ:28,hp:20,stun:20,windup:0,cooldown:10,flash:-5,face:0};g.enemies=[target];
 const tick=t=>{for(let i=0;i<Math.ceil(t*rate);i++)g.update(1/rate);};
 g.riteDashPress();tick(.4);g.riteDashRelease();tick(.2);assert.equal(g.rite.phase,'prayer');
 assert(g.riteSkill(0));let r=g.fxEvents.findLast(x=>x.rite?.type==='ripple');assert(r&&r.x===22&&r.z===28&&!r.rite.domainChoice&&r.rite.strength===1);
 assert.equal(g.hp,4);assert.equal(target.hp,19);assert.equal(target.stun,2);tick(.33);
 assert(g.riteSkill(0));r=g.fxEvents.findLast(x=>x.rite?.type==='ripple');assert(r&&r.x===22&&r.z===28&&r.rite.strength===2);
 assert.equal(g.hp,5);assert.equal(target.hp,18);tick(.35);assert.equal(target.hp,16);assert.equal(g.x,14);assert.equal(g.z,28);assert(!g.air);
}
console.log('PASS local Prayer choice folded waves, exact 2-pick damage/heal/stun at four rates and remote fixed target; peak/sum',peak,sum);
