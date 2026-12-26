const assert=require('node:assert/strict');
const {riteNormalMotion,riteNormalLeg}=require(process.argv[2]+'/empyrea.js');
const {Game}=require(process.argv[2]+'/play.js');
const {height}=require(process.argv[2]+'/island.js');
for(const beat of [0,1,2]){
 for(const t of [-1,0,.28,.8]){const c=riteNormalMotion(t,beat);assert.equal(c.weight,0);assert.equal(c.hover,0);assert.equal(c.release,0);}
 const peak=riteNormalMotion(.12,beat);assert(peak.weight>.97&&peak.hover>.19);assert(peak.hover<=.29);
 for(let i=0;i<100;i++){const t=i/100,c=riteNormalMotion(t,beat);assert(Object.values(c).every(Number.isFinite));for(const side of [-1,1]){const l=riteNormalLeg(t,beat,side);assert(Object.values(l).every(Number.isFinite));assert(l.weight>=0&&l.weight<=1);}}
}
assert.equal(riteNormalMotion(.12,0).yaw,-riteNormalMotion(.12,1).yaw);
assert(riteNormalMotion(.12,2).hover>riteNormalMotion(.12,0).hover);
assert.equal(riteNormalLeg(.12,0,1).thigh,riteNormalLeg(.12,1,-1).thigh);
for(const rate of [20,30,60,120]){
 const g=new Game();g.riteEnabled=true;g.hero=1;g.enemies=[];g.x=14;g.z=28;g.y=height(14,28);g.face=0;
 const target={x:22,z:28,homeX:22,homeZ:28,hp:20,stun:20,windup:0,cooldown:10,flash:-5,face:0};g.enemies=[target];
 for(let k=0;k<3;k++){
  const y=g.y;g.attack();const f=g.fxEvents.findLast(x=>x.rite?.type==='beam');assert.equal(f.rite.beat,k);assert(f.x===22&&f.z===28);assert.equal(target.hp,19-k);
  for(let i=0;i<Math.ceil(.36*rate);i++){g.update(1/rate);assert(!g.air);assert.equal(g.y,y);assert.equal(g.x,14);assert.equal(g.z,28);}
 }
 assert.equal(target.hp,17);
}
console.log('PASS three ornamental hovering normal poses, bounded zero endpoints, mirrored legs, no physical move/air/damage changes at four rates');
