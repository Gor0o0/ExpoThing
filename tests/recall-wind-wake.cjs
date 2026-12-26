const assert = require('node:assert/strict');
const {Mesh}=require(process.argv[2]+'/mesh.js');
const {recallWakeSection,recallWindWake,recallSwordPath}=require(process.argv[2]+'/dive.js');
for(let k=0;k<3;k++) for(const [x,z,y] of [[4,3,2],[-2,7,9],[0,0,0]]){
 const e={id:k+1,kind:'recall',variant:k,time:0,x,y,z,angle:.2,combo:0,target:[0,0,0]};
 for(let i=0;i<60;i++){
  const age=i/100,m=new Mesh();
  let prev=recallWakeSection(e,age,0);
  assert.equal(prev.power,0); assert.equal(prev.width,0);
  for(let j=1;j<=16;j++){
   const a=recallWakeSection(e,age,j/16);
   assert([...a.p,...a.left,...a.right,a.width,a.power].every(Number.isFinite));
   assert(a.power>=0&&a.power<=1 && a.width>=0);
   assert(Math.hypot(...a.left.map((n,i)=>n-a.p[i])) <= .74);
   assert(Math.hypot(...a.right.map((n,i)=>n-a.p[i])) <= .74);
   assert(Math.hypot(...a.p.map((n,i)=>n-prev.p[i]))<2);
   prev=a;
  }
  const end=recallSwordPath(e,Math.min(1,age/.29)**2*(3-2*Math.min(1,age/.29)));
  assert(Math.hypot(...prev.p.map((n,i)=>n-end[i]))<1e-8);
  recallWindWake(m,e,age);const d=m.finish();
  assert(d.every(Number.isFinite));assert(d.length/7<=960);
  if(i>=50)assert.equal(d.length,0);
 }
}
console.log('PASS: three recalling sword wakes taper along their true travelling paths, bounded vertex budget and expiry');
