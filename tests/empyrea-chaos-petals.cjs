const assert=require('node:assert/strict');
const {drawRite,riteChaosPetalCue}=require(process.argv[2]+'/empyrea.js');
const {Mesh}=require(process.argv[2]+'/mesh.js');
const {Game}=require(process.argv[2]+'/play.js');
const {height}=require(process.argv[2]+'/island.js');
const e={id:1,x:22,y:3,z:28,angle:Math.PI/2,rite:{type:'chaos',strength:2}};
assert.equal(riteChaosPetalCue(0,0).alpha,0);assert(riteChaosPetalCue(.45,0).alpha>.9);assert.equal(riteChaosPetalCue(1.5,0).alpha,0);
let peak=0;for(let i=0;i<=150;i++){
 const age=i/100,m=new Mesh();drawRite(m,e,age);const a=m.finish();assert(a.every(Number.isFinite));peak=Math.max(peak,a.length/7);
 for(let j=0;j<a.length;j+=7)assert(Math.hypot(a[j]-22,a[j+2]-28)<8.6);
 if(i===150)assert.equal(a.length,0);
 if(i===15){let core=0;for(let j=0;j<a.length;j+=7)if(Math.hypot(a[j]-22,a[j+2]-28)<.001&&a[j+1]>4&&a[j+1]<4.5)core++;assert(core>=36,'center of core precisely at target');}
}
assert(peak>0&&peak<14000,peak);
for(const rate of [20,30,60,120]){
 const g=new Game();g.riteEnabled=true;g.hero=1;g.enemies=[];g.x=14;g.z=28;g.y=height(14,28);g.face=0;g.rite.gauge=4;
 const target={x:22,z:28,homeX:22,homeZ:28,hp:20,stun:20,windup:0,cooldown:10,flash:-5,face:0};g.enemies=[target];
 const tick=t=>{for(let i=0;i<Math.ceil(t*rate);i++)g.update(1/rate);};
 g.riteDashPress();tick(.4);g.riteDashRelease();tick(.2);g.riteSkill(0);tick(.35);g.riteSkill(2);tick(.35);
 const f=g.fxEvents.find(x=>x.rite?.type==='chaos');assert(f&&f.x===22&&f.z===28);assert.equal(target.hp,16);tick(.6);assert.equal(target.hp,16);
}
console.log('PASS Chaos black folded petals, precise core x/z, bounded geometry, 2-pick mixed release at four rates; peak',peak);
