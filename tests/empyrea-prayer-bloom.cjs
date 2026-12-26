const assert=require('node:assert/strict');
const {drawRite,ritePrayerBloomCue,ritePrayerAlpha}=require(process.argv[2]+'/empyrea.js');
const {Mesh}=require(process.argv[2]+'/mesh.js');
const {Game}=require(process.argv[2]+'/play.js');
const {height}=require(process.argv[2]+'/island.js');
assert.equal(ritePrayerBloomCue(0).bloom,0);assert(ritePrayerBloomCue(.24).bloom>.9);assert.equal(ritePrayerBloomCue(.8).bloom,0);assert.equal(ritePrayerBloomCue(.8).sigil,1);
const e={id:5,x:22,y:3,z:28,angle:Math.PI/2,rite:{type:'prayer',strength:0,fadeAge:2}};
let peak=0,steady=0;for(let i=0;i<=224;i++){
 const t=i/100,c=ritePrayerBloomCue(t),m=new Mesh();assert(Object.values(c).every(x=>Number.isFinite(x)&&x>=0&&x<=1));drawRite(m,e,t);const data=m.finish();assert(data.every(Number.isFinite));peak=Math.max(peak,data.length/7);if(i===100)steady=data.length/7;
 for(let j=0;j<data.length;j+=7)assert(Math.hypot(data[j]-22,data[j+2]-28)<3.8&&data[j+1]>=3&&data[j+1]<5.9,'anchored local geometry');
 if(i===224)assert.equal(data.length,0);
}
assert(peak>steady&&peak<14000,peak);assert(steady<9252,steady);assert.equal(ritePrayerAlpha(2.24,2),0);
for(const rate of [20,30,60,120]){
 const g=new Game();g.riteEnabled=true;g.hero=1;g.enemies=[];g.x=14;g.z=28;g.y=height(14,28);g.face=0;g.rite.gauge=4;
 const target={x:22,z:28,homeX:22,homeZ:28,hp:20,stun:20,windup:0,cooldown:10,flash:-5,face:0};g.enemies=[target];
 const tick=t=>{for(let i=0;i<Math.ceil(t*rate);i++)g.update(1/rate);};
 g.riteDashPress();tick(.4);g.riteDashRelease();const p=g.fxEvents.find(x=>x.rite?.type==='prayer');assert(p&&p.x===22&&p.z===28);assert.equal(target.hp,20);
 tick(.2);g.riteSkill(0);tick(.35);g.riteSkill(0);tick(.35);const f=g.fxEvents.find(x=>x.rite?.type==='purity');assert(f&&f.x===22&&f.z===28);assert.equal(target.hp,16);assert.equal(p.x,22);assert.equal(p.z,28);const fading=g.fxEvents.find(x=>x.rite?.type==='prayer');assert(fading&&Number.isFinite(fading.rite.fadeAge));
}
console.log('PASS Prayer staged local white bloom, warm sigils, anchored original 2-pick damage/release and fade; peak/steady',peak,steady);
