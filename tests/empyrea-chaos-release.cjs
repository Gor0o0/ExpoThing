const {Buffer}=require('node:buffer');
const assert=require('node:assert/strict');
const {drawRite,riteChaosStages}=require(process.argv[2]+'/empyrea.js');
const {Mesh}=require(process.argv[2]+'/mesh.js');
const {Game}=require(process.argv[2]+'/play.js');
const {height}=require(process.argv[2]+'/island.js');
const ev={id:1,x:14,y:3,z:28,angle:.7,rite:{type:'chaos',strength:2}};
let peak=0;let fingerprints=[];
for(let i=0;i<=150;i++){
 const age=i/100,s=riteChaosStages(age);assert(Object.values(s).every(v=>Number.isFinite(v)&&v>=0&&v<=1));
 const m=new Mesh();drawRite(m,ev,age);const a=m.finish();assert(a.every(Number.isFinite));peak=Math.max(peak,a.length/7);
 for(let j=0;j<a.length;j+=7)assert(Math.hypot(a[j]-ev.x,a[j+2]-ev.z)<8.6,'local geometry footprint exceeded');
 if([15,40,65].includes(i))fingerprints.push(Buffer.from(a.buffer,a.byteOffset,a.byteLength).toString('base64'));
}
assert(peak>0&&peak<14000,peak);assert.equal(new Set(fingerprints).size,3);
assert.deepEqual(riteChaosStages(1.5),{gather:0,arch:0,burst:0,residue:0,pulse:0});
assert(riteChaosStages(.13).gather>riteChaosStages(.13).burst);
assert(riteChaosStages(.44).arch>.90&&riteChaosStages(.44).burst>.90);
assert(riteChaosStages(1.08).residue>riteChaosStages(1.08).gather);
for(const rate of [20,30,60,120]){
 const g=new Game();g.riteEnabled=true;g.hero=1;g.enemies=[];g.x=14;g.z=28;g.y=height(g.x,g.z);g.face=0;g.rite.gauge=4;
 const tick=t=>{for(let i=0;i<Math.ceil(t*rate);i++)g.update(1/rate);};
 const enemy={x:14,z:32.7,homeX:14,homeZ:32.7,hp:5,stun:20,windup:0,cooldown:10,flash:-5,face:0};g.enemies=[enemy];
 g.riteDashPress();tick(.4);g.riteDashRelease();tick(.2);assert.equal(g.rite.phase,'prayer');
 assert(g.riteSkill(0));tick(.34);assert(g.riteSkill(2));tick(.34);assert.equal(g.rite.phase,'finish');
 assert.equal(enemy.hp,1);assert.equal(g.fxEvents.filter(e=>e.rite?.type==='chaos').length,1);assert(Math.hypot(enemy.x-14,enemy.z-32.7)<1e-5);
 tick(1.5);assert.equal(g.rite.phase,'idle');assert.equal(enemy.hp,1);
}
console.log('PASS local Chaos stages, bounded mesh (peak verts '+peak+'), actual one 2HP release/pull at four rates, no extra hit or domain');
