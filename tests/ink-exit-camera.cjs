const assert=require('node:assert/strict');
const {stormShot,ruptureShot}=require(process.argv[2]+'/cinema.js');
const {height}=require(process.argv[2]+'/island.js');
const p={x:-4,y:height(-4,16),z:16,angle:Math.PI};
// A tiny upward framing move during the graphic interval, not a side flip.
for(let i=0;i<32;i++)for(const side of [-1,1]){
 const o={...p,angle:i*Math.PI/16};
 let prev;
 for(let t=2.65;t<=3.42;t+=1/240){
  const shot=stormShot(o,t,side,0);
  assert([...shot.eye,...shot.target,shot.fov,shot.roll].every(Number.isFinite));
  if(prev)assert(Math.hypot(...shot.target.map((x,j)=>x-prev.target[j]))<.10);
  const heading=Math.atan2(shot.eye[0]-o.x,shot.eye[2]-o.z);
  assert(side*Math.sin(heading-o.angle)>.75);
  prev=shot;
 }
 const a=stormShot(o,3.01,side,0),b=stormShot(o,3.28,side,0);
 assert(a.target[1]>b.target[1]+.5&&a.target[1]<b.target[1]+.7);
 const shot=ruptureShot(o,3.42,side,{eye:b.eye,target:b.target,fov:1,roll:0});
 assert(Math.sign(Math.sin(Math.atan2(shot.eye[0]-o.x,shot.eye[2]-o.z)-o.angle))===side);
}
console.log('PASS: ink camera lifts silhouette during brush transition then returns before final needle; 64 angle/side combinations, continuous aim and stable side');
