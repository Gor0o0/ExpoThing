const assert=require('node:assert/strict');
const {Mesh}=require(process.argv[2]+'/mesh.js');
const {height}=require(process.argv[2]+'/island.js');
const {riftFissureSection,drawFissures}=require(process.argv[2]+'/rift.js');
for(const angle of [0,.5,1.8,Math.PI])for(const offset of [0,8]){
 const e={id:5,kind:'burst',combo:0,time:0,x:3,z:-2,y:height(3,-2)+offset,angle};
 for(let k=0;k<8;k++){
  let a=null;
  for(let i=0;i<=10;i++){
   const q=riftFissureSection(e,k,i/10);
   assert([...q.center,...q.inner,...q.outer,q.width].every(Number.isFinite));
   assert(q.width>=0&&q.width<=.55);
   if(a)assert(Math.hypot(q.center[0]-a.center[0],q.center[2]-a.center[2])<1.6);
   if(offset===8)assert(Math.abs(q.center[1]-e.y)<.2);
   else assert(q.center[1]>=height(q.center[0],q.center[2])+.10-1e-8);
   a=q;
  }
  assert(riftFissureSection(e,k,1).width<riftFissureSection(e,k,.5).width*.2);
 }
 let peak=0;
 for(let i=0;i<=124;i++){
  const m=new Mesh();drawFissures(m,e,i/100);const d=m.finish();
  assert(d.every(Number.isFinite)&&d.length/7<=4800);peak=Math.max(peak,d.length/7);
  if(i<15||i>=124)assert.equal(d.length,0);
 }
 assert(peak>1500);
}
console.log('PASS angular independent fracture branches follow exact terrain/upper plane, narrow tips and bounded original lifespan');
