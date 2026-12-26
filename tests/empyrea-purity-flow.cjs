const assert=require('node:assert/strict');
const {drawRite,ritePurityFlow}=require(process.argv[2]+'/empyrea.js');
const {Mesh}=require(process.argv[2]+'/mesh.js');
const {Game}=require(process.argv[2]+'/play.js');
const {height}=require(process.argv[2]+'/island.js');
const e={id:5,x:22,y:3,z:28,angle:Math.PI/2,rite:{type:'purity',strength:2}};
assert.equal(ritePurityFlow(0).flow,0);assert(ritePurityFlow(.25).flow>.99);assert(ritePurityFlow(.75).flow>.99);assert.equal(ritePurityFlow(1.5).flow,0);
let peak=0,top=0;for(let i=0;i<=150;i++){
 const t=i/100,c=ritePurityFlow(t),m=new Mesh();assert(Object.values(c).every(x=>Number.isFinite(x)&&x>=0&&x<=1));drawRite(m,e,t);const data=m.finish();assert(data.every(Number.isFinite));peak=Math.max(peak,data.length/7);
 for(let j=0;j<data.length;j+=7){assert(Math.hypot(data[j]-22,data[j+2]-28)<5.6&&data[j+1]>=2.55&&data[j+1]<11.2);top=Math.max(top,data[j+1]);}
 if(i===150)assert.equal(data.length,0);
}
assert(top>10&&peak<13000,[top,peak]);
for(const rate of [20,30,60,120]){
 const g=new Game();g.riteEnabled=true;g.hero=1;g.enemies=[];g.x=14;g.z=28;g.y=height(14,28);g.face=0;g.rite.gauge=4;
 const target={x:22,z:28,homeX:22,homeZ:28,hp:20,stun:20,windup:0,cooldown:10,flash:-5,face:0};g.enemies=[target];
 const tick=t=>{for(let i=0;i<Math.ceil(t*rate);i++)g.update(1/rate);};
 g.riteDashPress();tick(.4);g.riteDashRelease();tick(.2);g.riteSkill(0);tick(.35);g.riteSkill(0);tick(.35);
 const f=g.fxEvents.find(x=>x.rite?.type==='purity');assert(f&&f.x===22&&f.z===28);assert.equal(target.hp,16);tick(.6);assert.equal(target.hp,16);
}
console.log('PASS Purity cohesive white-gold downpour, finite anchored geometry, no additional damage; peak/top',peak,top);
