const assert=require('node:assert/strict');
const {Mesh}=require(process.argv[2]+'/mesh.js');
const {height}=require(process.argv[2]+'/island.js');
const {recallGroundProfile,recallCrest}=require(process.argv[2]+'/dive.js');
for(let n=1;n<=3;n++)for(let k=0;k<n;k++){
 let prev=0;
 for(let t=0;t<=60;t++){
  const age=t/100,p=recallGroundProfile(.5,age,n,k);
  assert(p.radius>=prev-1e-10);prev=p.radius;
  assert(p.width>=0&&p.width<=p.radius*.28);
  for(let j=0;j<=34;j++){
   const q=j/34,r=recallGroundProfile(q,age,n,k);
   assert(Object.values(r).every(Number.isFinite));
   assert(r.width>=0&&r.alpha>=0&&r.alpha<=1);
   if(j===0||j===34)assert(r.width<1e-9&&r.alpha<1e-7);
  }
 }
 assert(recallGroundProfile(.5,.2,n,k).width>.15);
}
for(let n=1;n<=3;n++)for(const [x,z,y] of [[0,0,height(0,0)],[-12,-27,height(-12,-27)],[0,0,height(0,0)+8]])for(const angle of [0,.9,2.4]){
 const e={id:1,kind:'recallburst',variant:n,time:3,x,y,z,angle,combo:0};
 for(let i=0;i<136;i++){
  const m=new Mesh();recallCrest(m,e,3+i/100);const d=m.finish();
  assert(d.every(Number.isFinite));
  if(i<24||i>=94)assert.equal(d.length,0);
  for(let j=0;j<d.length;j+=7)assert(d[j+6]>=0&&d[j+6]<=1);
 }
}
console.log('PASS: recall ground crest expands along terrain, tapers its ends, stays finite and expires for all three sword counts');
