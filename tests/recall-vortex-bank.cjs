const assert=require('node:assert/strict');
const {Mesh}=require(process.argv[2]+'/mesh.js');
const {height}=require(process.argv[2]+'/island.js');
const {recallVortexBeat,recallVortexFold,recallRibbonProfile,recallCrest}=require(process.argv[2]+'/dive.js');
for(let n=1;n<=3;n++)for(let k=0;k<n;k++)for(let i=0;i<=62;i++){
 const {u,h}=recallVortexBeat(n,k,i/100);
 for(let j=0;j<=38;j++){
  const q=j/38,fold=recallVortexFold(q,u,k,h),p=recallRibbonProfile(q,u,k);
  assert(Object.values(fold).every(Number.isFinite));
  assert(fold.bank>=0&&fold.bank<=h-.33+1e-10);
  assert(fold.roll>=0&&fold.roll<=.95+1e-9&&fold.spread>=0&&fold.spread<=1.30*p.width+1e-9);
  assert(fold.white>=.76&&fold.white<=1);
  if(j===0||j===38)assert(fold.roll<1e-8&&fold.spread<1e-8);
 }
}
assert(recallVortexFold(.5,.4,0,1.3).bank>recallRibbonProfile(.5,.4,0).tilt);
let peak=0;
for(let n=1;n<=3;n++)for(const [x,z,y] of [[0,0,height(0,0)],[-12,-27,height(-12,-27)],[0,0,height(0,0)+8]])for(const angle of [0,.9,2.4]){
 const e={id:1,kind:'recallburst',variant:n,time:3,x,y,z,angle,combo:0};
 for(let i=0;i<136;i++){
  const m=new Mesh();recallCrest(m,e,3+i/100);const d=m.finish();assert(d.every(Number.isFinite));
  peak=Math.max(peak,d.length/7);if(i<24||i>=94)assert(d.length===0);
  for(let j=0;j<d.length;j+=7)assert(d[j+6]>=0&&d[j+6]<=1&&Math.hypot(d[j]-x,d[j+2]-z)<12&&Math.abs(d[j+1]-y)<8);
 }
}
assert.equal(peak,9666);
console.log('PASS banked recall pressure rings, tapered folds, bounded alpha/extent, original peak and lifetime for all three sword counts');
