const assert=require('node:assert/strict');
const {chargedFanProfile,chargedPressure}=require(process.argv[2]+'/effects.js');
const {height}=require(process.argv[2]+'/island.js');
const {Mesh}=require(process.argv[2]+'/mesh.js');
for(const push of [0,.25,.5,1]) {
 const a=chargedFanProfile(0,1.3,push,4,3);
 assert.equal(a.r,0); assert.equal(a.curve,0); assert.equal(a.rise,0);
 const b=chargedFanProfile(.6,1.3,push,4,3), c=chargedFanProfile(.6,-1.3,push,4,3);
 assert(b.curve>0); assert.equal(b.curve,-c.curve); assert(b.rise>3*.6*.6);
 assert(b.width>a.width); assert.equal(chargedFanProfile(1,1.3,push,4,3).rise,3);
}
for(const angle of [0,1.2,3.8]) for(const y of [0,5]){
 const e={id:73,kind:'heavystrike',time:0,x:3,z:8,y:height(3,8)+y,angle,combo:0};
 for(const age of [.05,.10,.18,.26,.4]){
  const m=new Mesh();chargedPressure(m,e,age);const v=m.finish();assert(v.length>0&&v.every(Number.isFinite));
 }
 const m=new Mesh();chargedPressure(m,e,.455);assert.equal(m.finish().length,0);
}
console.log('PASS: opposed curved pressure spokes preserve endpoint rise, tapered width and expiry');
