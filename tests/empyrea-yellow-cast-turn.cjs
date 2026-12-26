const assert=require('node:assert/strict');
const {riteYellowMotion,riteYellowLeg}=require(process.argv[2]+'/empyrea.js');
const {Game}=require(process.argv[2]+'/play.js');
const {height}=require(process.argv[2]+'/island.js');
for(const d of [0,.5,-.5,Math.PI/2,-Math.PI/2,Math.PI-1e-4,-Math.PI+1e-4]){
 for(const t of [-1,0,.48,.8]){const p=riteYellowMotion(t,0,d);for(const k of ['weight','release','yaw','roll','lean','lift','reach'])assert(Math.abs(p[k])<1e-9,[d,t,k,p[k]]);}
 for(let i=0;i<100;i++){const t=i/100,p=riteYellowMotion(t,0,d);assert(Object.values(p).every(Number.isFinite));assert(p.weight>=0&&p.weight<=1&&Math.abs(p.yaw)<3.3&&p.lift<=.20);for(const s of [-1,1])assert(Object.values(riteYellowLeg(t,0,d,s)).every(Number.isFinite));}
}
for(const t of [.09,.18,.27,.39]){const a=riteYellowMotion(t,0,Math.PI/2),b=riteYellowMotion(t,0,-Math.PI/2);assert(Math.abs(a.yaw+b.yaw)<1e-9);assert(Math.abs(a.roll+b.roll)<1e-9);}
for(const rate of [20,30,60,120]){
 const g=new Game();g.riteEnabled=true;g.hero=1;g.enemies=[];g.x=14;g.z=28;g.y=height(14,28);g.face=0;g.yaw=0;
 const target={x:22,z:28,homeX:22,homeZ:28,hp:20,stun:20,windup:0,cooldown:10,flash:-5,face:0};g.enemies=[target];
 g.stickX=1;assert(g.riteSkill(1));g.stickX=0;const e=g.fxEvents.find(x=>x.rite?.type==='yellow');assert(e&&e.x===22&&e.z===28);assert.equal(target.hp,18);
 for(let i=0;i<Math.ceil(.24*rate);i++)g.update(1/rate);
 assert(Math.abs(g.x-16.5)<.001);assert(Math.abs(g.z-28)<.001);assert.equal(target.hp,18);
}
console.log('PASS direction-aware Yellow turn/leg recovery, mirrored pose, original 2.5m travel and fixed 8m target damage at four rates');
