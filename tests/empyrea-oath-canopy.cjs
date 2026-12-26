const assert=require('node:assert/strict');
const {drawRite,riteOathCue,riteOathShaft,riteSkyBeat}=require(process.argv[2]+'/empyrea.js');
const {Mesh}=require(process.argv[2]+'/mesh.js');
const {Game}=require(process.argv[2]+'/play.js');
const {height}=require(process.argv[2]+'/island.js');
for(const n of [0,1,2,3]){
 const ev={id:1,x:14,y:3,z:28,angle:.7,rite:{type:'oath',strength:n}};let peak=0,maxY=0;
 for(let i=0;i<=230;i++){const age=i/100,m=new Mesh();drawRite(m,ev,age);const a=m.finish();assert(a.every(Number.isFinite));peak=Math.max(peak,a.length/7);for(let j=0;j<a.length;j+=7)maxY=Math.max(maxY,a[j+1]-ev.y);}
 assert(peak>0&&peak<14000,peak);assert(maxY>6);console.log('Oath choices',n,'peak verts',peak);
}
let prev=9;for(let i=0;i<=100;i++){const s=riteOathShaft(i/100,.19,7);assert(s.head<=prev+1e-8&&s.head>=.18-1e-8&&s.tail>=s.head);prev=s.head;}
for(let i=-20;i<=230;i++){const c=riteOathCue(i/100);assert(Object.values(c).every(v=>Number.isFinite(v)&&v>=0&&v<=1))}
assert.deepEqual(riteOathCue(2.3),{pose:0,raise:0,open:0,frame:0,lift:0});
assert.equal(riteSkyBeat('oath',1).red,0);assert.equal(riteSkyBeat('oath',2.3).strength,0);
for(const rate of [20,30,60,120]){
 const g=new Game();g.riteEnabled=true;g.hero=1;g.enemies=[];g.x=14;g.z=28;g.y=height(g.x,g.z);g.charge=3;g.face=0;
 const enemy={x:22,z:28,homeX:22,homeZ:28,hp:9,stun:20,windup:0,cooldown:10,flash:-5,face:0};g.enemies=[enemy];
 const tick=t=>{for(let i=0;i<Math.ceil(t*rate);i++)g.update(1/rate);};
 g.ultimate();assert(g.riteSkill(0));tick(.21);assert.deepEqual(g.rite.picks,[0]);tick(.31);assert(g.riteSkill(1));tick(.31);assert(g.riteSkill(2));assert.equal(enemy.hp,6);
 tick(.35);assert.equal(enemy.hp,0);assert.equal(g.fxEvents.filter(e=>e.rite?.type==='oath').length,1);assert.equal(g.charge,0);
 tick(2.4);assert.equal(g.rite.phase,'idle');
}
console.log('PASS canopy geometry budget, descending shafts, exact recovery, original damage/3 picks and sky cutoff');
