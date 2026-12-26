const assert=require('node:assert/strict');
const {Buffer}=require("node:buffer");
const {sealReticleProfile,sealGatherPose,WindGeometry}=require(process.argv[2]+'/effects.js');
const {height}=require(process.argv[2]+'/island.js');
const TAU=Math.PI*2;
for(const age of [.12,.22,.33,.47,.62]){
  const corner=sealReticleProfile(0,age),mid=sealReticleProfile(TAU/12,age);
  assert(Math.abs(Math.hypot(corner.x,corner.y)-1)<1e-10);
  assert(Math.hypot(mid.x,mid.y)<.94&&Math.hypot(mid.x,mid.y)>.86);
  assert(corner.width>mid.width&&corner.light>mid.light);
  let last=sealReticleProfile(-TAU,age);
  for(let i=1;i<=720;i++){
    const angle=-TAU+2*TAU*i/720,p=sealReticleProfile(angle,age),r=sealReticleProfile(angle+TAU,age);
    assert(Object.values(p).every(Number.isFinite));
    assert(Math.hypot(p.x-last.x,p.y-last.y)<.03);
    for(const k of Object.keys(p))assert(Math.abs(p[k]-r[k])<1e-10);
    last=p;
  }
}
assert(sealGatherPose(.22,0).radius>sealGatherPose(.54,0).radius);
const old=process.argv[3]&&require(process.argv[3]+'/effects.js');
for(const angle of [0,Math.PI/2,Math.PI,4.7])for(const extra of [0,6]){
  const event={id:212,kind:'skill',x:3,z:8,y:height(3,8)+extra,angle,time:2,combo:0};
  const a=new WindGeometry(),b=old&&new old.WindGeometry();let changed=0;
  for(let i=0;i<128;i++){
    const t=event.time+i/100,data=a.build(t,[event]);assert(data.every(Number.isFinite)&&data.length<120000);
    if(b){const prior=b.build(t,[event]);assert(data.length<=prior.length);if(i>=66||i===0)assert.deepEqual(data,prior);else if(!Buffer.from(data.buffer,data.byteOffset,data.byteLength).equals(Buffer.from(prior.buffer,prior.byteOffset,prior.byteLength)))changed++;}
  }
  if(b)assert(changed>25);
}
console.log('PASS six-corner rotating seal focus, continuous bounded geometry/expiry and exact unaffected phases');
