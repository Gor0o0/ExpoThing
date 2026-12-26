const assert=require('node:assert/strict');
const {nativeWindmillRotor,detailedWindmill}=require(process.argv[2]+'/models/windmillLod.js');
const {windmillRotor}=require(process.argv[2]+'/models/windmillRotor.js');
const counts=[nativeWindmillRotor().finish(),windmillRotor().finish()].map(x=>x.length/21);
assert.deepEqual(counts,[312,700]);
for(const raw of [nativeWindmillRotor().finish(),windmillRotor().finish()]){
  const xyz=[[],[],[]];
  for(let i=0;i<raw.length;i+=7)for(let k=0;k<3;k++)xyz[k].push(raw[i+k]);
  for(let k=0;k<2;k++){assert(Math.abs(Math.max(...xyz[k])-4.49)<.05);assert(Math.abs(Math.min(...xyz[k])+4.49)<.05);}
  assert(Math.max(...xyz[2])<.56&&Math.min(...xyz[2])>-.41);
}
for(const [quality,inner,outer] of [['high',38,48],['balanced',24,31]]){
  assert(detailedWindmill(quality,inner-1,false));
  assert(!detailedWindmill(quality,outer+1,true));
  const mid=(inner+outer)/2;
  for(let i=0;i<80;i++){
    const d=mid+Math.sin(i)*2;
    assert(detailedWindmill(quality,d,true));
    assert(!detailedWindmill(quality,d,false));
  }
}
assert(detailedWindmill('high',35));assert(!detailedWindmill('balanced',35));
console.log('PASS: native/Blender rotor envelope, triangle budget, quality and hysteretic distance thresholds');
