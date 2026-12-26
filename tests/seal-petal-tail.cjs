const assert=require('node:assert/strict');
const {sealPetalTail,sealFieldBeat}=require(process.argv[2]+'/effects.js');
assert.equal(sealPetalTail(0),1);
assert.equal(sealPetalTail(.24),1);
assert(sealPetalTail(.38)>0 && sealPetalTail(.38)<1);
assert(sealPetalTail(.50)<sealPetalTail(.38));
assert.equal(sealPetalTail(.60),0);
assert.equal(sealPetalTail(1.50),0);
assert(sealFieldBeat(.42).edge>0);
for(let n=0;n<150;n++){
 const a=sealPetalTail(n/100),b=sealPetalTail((n+1)/100);
 assert(a>=0&&a<=1&&b<=a);
}
console.log('PASS seal pressure petals fade together with square field');
