const assert=require('node:assert/strict');
const {stormHaloProfile,drawStorm,SKY_PULL}=require(process.argv[2]+'/storm.js');
const {Mesh}=require(process.argv[2]+'/mesh.js');
for(let k=0;k<3;k++)for(let frame=0;frame<=90;frame++){
 const t=frame/60;
 for(let j=0;j<=60;j++){
  const u=j/60,p=stormHaloProfile(t,u,k);
  assert(Object.values(p).every(Number.isFinite));
  assert(p.crest>=0&&p.crest<=1&&Math.abs(p.fold)<=1&&p.shoulder>=.63&&p.shoulder<=2.42&&p.inner>=.8&&p.inner<=1.62&&p.rim>=.67&&p.rim<=1);
  if(j===0||j===60)assert(Math.abs(p.crest)+Math.abs(p.fold)<1e-8);
 }
}
for(let k=0;k<3;k++){
 const peak=t=>Array.from({length:101},(_,i)=>({i,p:stormHaloProfile(t,i/100,k).crest})).sort((a,b)=>b.p-a.p)[0].i;
 assert(peak(.95)>peak(.25)+30);
}
const event={kind:'ultimate',time:0,id:1,combo:0,x:0,y:2,z:0,angle:0};
for(let i=0;i<180;i++){
 const m=new Mesh();drawStorm(m,event,i/60,1);const d=m.finish();assert(d.length%21===0&&d.every(Number.isFinite));
}
assert.equal(SKY_PULL,1.48);
console.log('PASS: torn halo shoulders remain finite, crest advances across independent cloud arms; fixed cinematic handoff');
