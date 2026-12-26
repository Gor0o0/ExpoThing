const assert=require('node:assert/strict');
const {prismWakeProfile,prismWakeBeat}=require(process.argv[2]+'/duel.js');
const first=prismWakeProfile(0),mid=prismWakeProfile(.5),end=prismWakeProfile(1);
assert(mid.spread>first.spread+.5&&mid.spread>end.spread+.5);
assert(end.curl>mid.curl+.5);assert(mid.rim>first.rim);
for(let n=0;n<=100;n++)assert(Object.values(prismWakeProfile(n/100)).every(Number.isFinite));
assert.equal(prismWakeBeat(.35).power,0);assert(prismWakeBeat(.48).power>.99);assert.equal(prismWakeBeat(.85).power,0);
console.log('PASS fourth attack pressure wakes broaden and curl at unchanged release envelope');
