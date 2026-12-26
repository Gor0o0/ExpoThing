const assert=require('node:assert/strict');
const {mix}=require(process.argv[2]+'/mesh.js');
const {village}=require(process.argv[2]+'/scenery.js');
const {combatTrialSite,sentryArena,obstacles}=require(process.argv[2]+'/island.js');
// Generated decorative shoreline meshes share these three baked toon
// palette colours. Inspect the actual static buffer, not a second RNG.
const colors=[.04,.5,1].map(t=>mix(0x616d86,0xc5c9b9,t));
const data=village().mesh.finish();
let count=0;
for(let i=0;i<data.length;i+=7){
  const color=(Math.round(data[i+3]*255)<<16)|(Math.round(data[i+4]*255)<<8)|Math.round(data[i+5]*255);
  if(!colors.includes(color))continue;
  count++;
  for(const arena of [combatTrialSite,sentryArena])assert(Math.hypot(data[i]-arena.x,data[i+2]-arena.z)>=arena.r-1e-5,'decorative pebble overlaps arena');
}
assert(count>0,'unrelated shore pebbles remain');
// The reported rock was not a collider. Do not solve by changing physics.
assert(!obstacles.some(([x,z])=>Math.hypot(x-11.324883435505498,z+31.1798410283793)<.001));
assert.deepEqual(combatTrialSite,{x:12,z:-33,r:6.5,startX:12,startZ:-30.8,startRadius:1.75});
assert.deepEqual(sentryArena,{x:-2,z:-36,r:6});
console.log('PASS: decorative shoreline stones preserved, both combat zones clear, trial layout and collision unchanged');
