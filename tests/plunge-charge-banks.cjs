const assert=require('node:assert/strict');
const {plungeCharge,plungeNeedleBeat}=require(process.argv[2]+'/dive.js');
const {Mesh}=require(process.argv[2]+'/mesh.js');
const {height}=require(process.argv[2]+'/island.js');
let frames=0,refs=0,peak=0;
for(const [x,z,up] of [[12,-28,3],[64.4,-29.3,6],[-26,-58.8,1.5],[4,-6,4]])for(const angle of [0,.83,Math.PI,-1.62])for(const target of [false,true])for(let i=0;i<55;i++){
 const y=height(x,z)+up,age=i/100,e={id:193,kind:'plungecharge',time:0,x,y,z,angle,combo:1,target:target?[x+Math.sin(angle)*2,y-up,z+Math.cos(angle)*2]:undefined};
 const m=new Mesh();plungeCharge(m,e,age);const d=m.finish();assert(d.every(Number.isFinite));
 if(age>=.52)assert.equal(d.length,0);
 for(let j=0;j<d.length;j+=7){
  assert(d[j+6]>=0&&d[j+6]<=1.01);
  assert(Math.hypot(d[j]-x,d[j+2]-z)<6&&Math.abs(d[j+1]-y)<8);
 }
 const n=plungeNeedleBeat(age,-up);
 assert(n.power>=0&&n.power<=1&&n.length>=1.28&&n.length<=3.63+1e-8);
 frames++;refs+=d.length/7;peak=Math.max(peak,d.length/7);
}
assert.equal(frames,1760);assert.equal(refs,8460288);assert.equal(peak,7188);
console.log('PASS 1760 banked aerial charge samples finite and bounded, exact previous total/peak refs, unchanged needle clock and expiry');
