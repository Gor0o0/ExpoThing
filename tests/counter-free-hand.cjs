const assert=require('node:assert/strict');
const {counterSwordCue}=require(process.argv[2]+'/animation.js');
const at=t=>counterSwordCue(t);
assert.equal(at(0).freeGuard,0); assert.equal(at(0).freeOpen,0);
assert(at(.18).freeGuard>.98&&at(.18).freeOpen===0);
assert(at(.431).freeGuard===0&&at(.431).freeOpen>.95);
assert(at(.55).freeOpen>.9);assert.equal(at(.82).freeOpen,0);
let p=at(0);for(let i=1;i<=240;i++){const q=at(i*1.05/240);for(const k of ['freeGuard','freeOpen']){assert(Number.isFinite(q[k]));assert(q[k]>=0&&q[k]<=1&&Math.abs(q[k]-p[k])<.08)}p=q;}
console.log('PASS: counter free hand guards draw, opens at existing contact, settles without timing change');
