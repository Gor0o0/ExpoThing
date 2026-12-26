const assert=require('node:assert/strict');
const {drawRite,riteFieldBlastCue}=require(process.argv[2]+'/empyrea.js');
const {Mesh}=require(process.argv[2]+'/mesh.js');
const {Game}=require(process.argv[2]+'/play.js');
const {height}=require(process.argv[2]+'/island.js');
const ev={x:22,y:3,z:28,angle:Math.PI/2,id:1,rite:{type:'blue',strength:1,caster:[14,3,28]}};
assert.equal(riteFieldBlastCue(0).crest,0);assert(riteFieldBlastCue(.28).crest>.9);assert.equal(riteFieldBlastCue(1.3).crest,0);
let peak=0,prev=-1;for(let i=0;i<=130;i++){
 const age=i/100,c=riteFieldBlastCue(age),m=new Mesh();assert(Object.values(c).every(v=>Number.isFinite(v)&&v>=0&&v<=1));assert(c.travel>=prev);prev=c.travel;
 drawRite(m,ev,age);const data=m.finish();assert(data.every(Number.isFinite));peak=Math.max(peak,data.length/7);
 for(let j=0;j<data.length;j+=7)assert(Math.abs(data[j]-22)<5.4&&Math.abs(data[j+2]-28)<4.0);
 if(i===130)assert.equal(data.length,0);
}
assert(peak>2100&&peak<6400,peak);
for(const rate of [20,30,60,120]){
 const g=new Game();g.riteEnabled=true;g.hero=1;g.enemies=[];g.x=14;g.z=28;g.y=height(14,28);g.face=0;
 const e={x:22,z:28,homeX:22,homeZ:28,hp:20,stun:20,windup:0,cooldown:10,flash:-5,face:0};g.enemies=[e];
 assert(g.riteSkill(2));assert.equal(e.hp,18);assert.equal(e.stun,2);const f=g.fxEvents.find(x=>x.rite?.type==='blue');assert(f.x===22&&f.z===28);
 for(let i=0;i<Math.ceil(1.4*rate);i++)g.update(1/rate);assert.equal(e.hp,18);
}
console.log('PASS Blue curved travelling pressure wave, monotonic travel/fade, fixed footprint, 2 damage/stun unchanged; peak',peak);
