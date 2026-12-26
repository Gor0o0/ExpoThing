const assert=require('node:assert/strict');
const {drawRite,riteYellowCrownCue}=require(process.argv[2]+'/empyrea.js');
const {Mesh}=require(process.argv[2]+'/mesh.js');
const {Game}=require(process.argv[2]+'/play.js');
const {height}=require(process.argv[2]+'/island.js');
const e={id:5,x:22,y:3,z:28,angle:Math.PI/2,rite:{type:'yellow',strength:1,caster:[14,3,28],travelAngle:-Math.PI/2}};
for(let k=0;k<6;k++){
 assert.equal(riteYellowCrownCue(0,k).a,0);assert(riteYellowCrownCue(.32,k).a>.75);assert.equal(riteYellowCrownCue(.85,k).a,0);
 const a=riteYellowCrownCue(.25,k),b=riteYellowCrownCue(.44,k);assert(b.radius>a.radius&&b.theta>a.theta);
}
let peak=0;let wide=0;for(let i=0;i<=85;i++){
 const t=i/100,m=new Mesh();drawRite(m,e,t);const data=m.finish();assert(data.every(Number.isFinite));peak=Math.max(peak,data.length/7);
 for(let j=0;j<data.length;j+=7){assert(data[j]>=10.8&&data[j]<=25.2&&Math.abs(data[j+2]-28)<3.2,'geometry belongs to committed travel and target');if(t>.48&&Math.hypot(data[j]-22,data[j+2]-28)<3.2)wide++;}
 if(i===85)assert.equal(data.length,0);
}
assert(peak>2100&&peak<=9780,peak);assert(wide>1000,'later local crown remains visible independent of caster motion');
for(const rate of [20,30,60,120]){
 const g=new Game();g.riteEnabled=true;g.hero=1;g.enemies=[];g.x=14;g.z=28;g.y=height(14,28);g.face=0;g.stickX=-1;
 const target={x:22,z:28,homeX:22,homeZ:28,hp:3,stun:20,windup:0,cooldown:10,flash:-5,face:0};g.enemies=[target];
 assert(g.riteSkill(1));assert.equal(target.hp,1);const f=g.fxEvents.find(x=>x.rite?.type==='yellow');assert.equal(f.x,22);assert.equal(f.z,28);assert(Math.abs(g.rite.yellowAngle+Math.PI/2)<1e-5);
 g.stickX=0;for(let i=0;i<Math.ceil(.9*rate);i++)g.update(1/rate);assert.equal(target.hp,1);assert.equal(f.x,22);assert.equal(f.z,28);
}
console.log('PASS Yellow local independent six-star crown, original expiry and anchored damage/travel, finite geometry peak',peak);
