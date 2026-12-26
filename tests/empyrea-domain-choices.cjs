const {Buffer}=require('node:buffer');
const assert=require('node:assert/strict');
const {drawRite,riteDomainChoiceCue}=require(process.argv[2]+'/empyrea.js');
const {Mesh}=require(process.argv[2]+'/mesh.js');
const {Game}=require(process.argv[2]+'/play.js');
const {height}=require(process.argv[2]+'/island.js');
for(const rate of [20,30,60,120]){
 const g=new Game();g.riteEnabled=true;g.hero=1;g.enemies=[];g.x=14;g.z=28;g.y=height(14,28);g.face=0;g.charge=3;
 const target={x:22,z:28,homeX:22,homeZ:28,hp:20,stun:20,windup:0,cooldown:10,flash:-5,face:0};g.enemies=[target];
 const tick=t=>{for(let i=0;i<Math.ceil(t*rate);i++)g.update(1/rate);};
 g.ultimate();tick(.2);for(let n=0;n<3;n++){assert(g.riteSkill(n));const e=g.fxEvents.findLast(x=>x.rite?.type==='ripple');assert(e&&e.x===22&&e.z===28&&e.rite.domainChoice&&e.rite.strength===n+1);assert.equal(target.hp,19-n);tick(.33);}
 assert.equal(target.hp,11);assert(g.fxEvents.find(x=>x.rite?.type==='oath'&&x.x===22&&x.z===28));tick(.5);assert.equal(target.hp,11);
 const p=new Game();p.riteEnabled=true;p.hero=1;p.rite.gauge=4;p.enemies=[];p.riteDashPress();for(let i=0;i<Math.ceil(.6*rate);i++)p.update(1/rate);p.riteDashRelease();assert(p.riteSkill(0));assert(!p.fxEvents.find(x=>x.rite?.type==='ripple').rite.domainChoice);
}
const peaks=[],meshes=[];
for(let n=1;n<=3;n++){
 let peak=0,maxY=-Infinity;for(let i=0;i<=85;i++){
  const age=i/100,c=riteDomainChoiceCue(age),m=new Mesh();
  assert(Object.values(c).every(x=>Number.isFinite(x)&&x>=0&&x<=1));
  drawRite(m,{id:5,x:22,y:3,z:28,angle:Math.PI/2,rite:{type:'ripple',strength:n,color:0,domainChoice:true}},age);
  const data=m.finish();assert(data.every(Number.isFinite));peak=Math.max(peak,data.length/7);
  // First choice now has two taller pressure arches; the second and third keep the original bounds.
  for(let j=0;j<data.length;j+=7){maxY=Math.max(maxY,data[j+1]);assert(Math.hypot(data[j]-22,data[j+2]-28)<4.4&&data[j+1]>=2.55&&data[j+1]<(n===1?5.7:5.5));}
  if(i===20)meshes.push(Buffer.from(data.buffer));if(i===85)assert.equal(data.length,0);
 }if(n===1)assert(maxY>5.5&&maxY<5.7);peaks.push(peak);
}
assert(peaks.every(x=>x<14000));assert(!meshes[0].equals(meshes[1])&&!meshes[1].equals(meshes[2]));
console.log('PASS three distinct Domain choice local visual envelopes, four rates exact 3+6 damage, unchanged Prayer; peaks',peaks);
