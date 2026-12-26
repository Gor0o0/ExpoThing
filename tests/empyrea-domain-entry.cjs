const assert=require('node:assert/strict');
const {riteDomainEntryCue,drawRite}=require(process.argv[2]+'/empyrea.js');
const {Mesh}=require(process.argv[2]+'/mesh.js');
const {Game}=require(process.argv[2]+'/play.js');
const {height}=require(process.argv[2]+'/island.js');
assert.equal(riteDomainEntryCue(0).burst,0);assert(riteDomainEntryCue(.25).burst>.95);assert.equal(riteDomainEntryCue(.90).burst,0);
let peak=0,steady=0,last=0,peakY=0;
for(let i=0;i<=800;i++){
 const t=i/100,c=riteDomainEntryCue(t),m=new Mesh();assert(c.r>=last&&c.r<=8);last=c.r;
 drawRite(m,{id:5,x:22,y:3,z:28,angle:Math.PI/2,rite:{type:'domain',strength:0}},t);const d=m.finish();assert(d.every(Number.isFinite));peak=Math.max(peak,d.length/7);if(i===100)steady=d.length/7;
 for(let j=0;j<d.length;j+=7){assert(Math.hypot(d[j]-22,d[j+2]-28)<8.3&&d[j+1]>=2.6&&d[j+1]<5.5);if(i<50)peakY=Math.max(peakY,d[j+1]);}
 if(i===800)assert.equal(d.length,0);
}
assert(peakY>4.5&&peak<=7560&&steady<=4500,[peakY,peak,steady]);
for(const rate of [20,30,60,120]){
 const g=new Game();g.riteEnabled=true;g.hero=1;g.enemies=[];g.x=14;g.z=28;g.y=height(14,28);g.face=0;g.charge=3;
 const target={x:22,z:28,homeX:22,homeZ:28,hp:20,stun:20,windup:0,cooldown:10,flash:-5,face:0};g.enemies=[target];
 const tick=t=>{for(let i=0;i<Math.ceil(t*rate);i++)g.update(1/rate);};
 g.ultimate();const d=g.fxEvents.find(x=>x.rite?.type==='domain');assert(d&&d.x===22&&d.z===28);tick(.6);assert.equal(target.hp,20);
 for(const c of [0,1,2]){assert(g.riteSkill(c));tick(.35);}assert.equal(target.hp,11);assert(!g.fxEvents.some(x=>x.rite?.type==='domain'));assert(g.fxEvents.find(x=>x.rite?.type==='oath'));assert.equal(g.charge,0);
}
console.log('PASS one world-space expanding petal wave, unchanged 8m area, compact steady boundary, exact 3-choice damage/removal at four rates; peak/steady',peak,steady);
