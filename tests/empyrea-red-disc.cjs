const assert=require('node:assert/strict');
const {drawRite,riteRedCue}=require(process.argv[2]+'/empyrea.js');
const {Mesh}=require(process.argv[2]+'/mesh.js');
const {Game}=require(process.argv[2]+'/play.js');
const {height}=require(process.argv[2]+'/island.js');
const e={id:1,x:22,y:3,z:28,angle:Math.PI/2,rite:{type:'red',strength:1,caster:[14,3,28]}};
assert.equal(riteRedCue(0).disc,0);assert.equal(riteRedCue(0).column,0);assert(riteRedCue(.30).disc>.95);assert(riteRedCue(.54).column>.9);assert.equal(riteRedCue(.85).disc,0);assert.equal(riteRedCue(.85).column,0);
let peak=0;
for(let i=0;i<=85;i++){
 const t=i/100,c=riteRedCue(t);assert(Object.values(c).every(v=>Number.isFinite(v)&&v>=0&&v<=1));
 const m=new Mesh();drawRite(m,e,t);const data=m.finish();assert(data.every(Number.isFinite));peak=Math.max(peak,data.length/7);
 for(let j=0;j<data.length;j+=7){assert(data[j]>=13.1&&data[j]<=25.3&&Math.abs(data[j+2]-28)<3.3,'geometry should lie in travel lane or local captured disc');}
 if(i===85)assert.equal(data.length,0);
}
assert(peak>2100&&peak<6400,peak);
for(const rate of [20,30,60,120]){
 const g=new Game();g.riteEnabled=true;g.hero=1;g.enemies=[];g.x=14;g.z=28;g.y=height(14,28);g.face=0;
 const target={x:22,z:28,homeX:22,homeZ:28,hp:3,stun:20,windup:0,cooldown:10,flash:-5,face:0};g.enemies=[target];
 assert(g.riteSkill(0));assert.equal(target.hp,1);const f=g.fxEvents.find(x=>x.rite?.type==='red');assert.equal(f.x,22);assert.equal(f.z,28);g.stickY=1;
 for(let i=0;i<Math.ceil(.9*rate);i++)g.update(1/rate);assert.equal(target.hp,1);assert.equal(f.x,22);assert.equal(f.z,28);
}
console.log('PASS Red staged filled disc and local column/fade, unchanged anchored hit at four rates; peak vertices',peak);
