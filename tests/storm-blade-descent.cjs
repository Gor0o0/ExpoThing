const assert=require('node:assert/strict');
const {stormBladeDescent,stormBeat,drawStorm,SKY_PULL}=require(process.argv[2]+'/storm.js');
const {Mesh}=require(process.argv[2]+'/mesh.js');
for(let i=0;i<9;i++){
 let last=stormBladeDescent(0,i);
 for(let t=0;t<=150;t++){
  const b=stormBladeDescent(t/100,i);
  assert(Object.values(b).every(Number.isFinite));
  assert(b.radius<=last.radius+1e-8&&b.height<=last.height+1e-8);
  assert(b.radius>3&&b.height>3.5&&b.strength>=0&&b.strength<=1);
  last=b;
 }
 assert(stormBladeDescent(.82,i).radius<stormBladeDescent(.23,i).radius-0.8);
 assert(stormBladeDescent(.82,i).strength>.9);
 assert.equal(stormBladeDescent(1.48,i).strength,0);
}
const event={kind:'ultimate',time:0,id:1,combo:0,x:0,y:2,z:0,angle:0};
for(let i=0;i<150;i++){const m=new Mesh();drawStorm(m,event,i/100,1);const d=m.finish();assert(d.length%21===0&&d.every(Number.isFinite));}
assert.equal(SKY_PULL,1.48);assert(stormBeat(.55).red===0);
console.log('PASS: descending blades keep separate finite trajectories, fade before hard storm cut, no oversized convergence');
