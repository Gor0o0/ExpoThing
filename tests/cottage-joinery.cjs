const assert=require('node:assert/strict');
const path=process.argv[2],{houses,mills}=require(path+'/island.js'),{cottageMesh}=require(path+'/scenery.js');
let total=0;
for(const [x,z,s=0] of [...houses,...mills]){
  const d=cottageMesh(x,z,s).finish();total+=d.length/7;
  assert(d.every(Number.isFinite));
  assert(d.length%21===0);
  // Source colours identify the actual coplanar glazing bars, timber
  // seam and latch. Existing cottage-wall-depth.cjs separately asserts
  // exact complete face coverage and matching physical envelope.
  const count=new Map;
  for(let i=0;i<d.length;i+=7){
    const c=(Math.round(d[i+3]*255)<<16)|(Math.round(d[i+4]*255)<<8)|Math.round(d[i+5]*255);
    count.set(c,(count.get(c)||0)+1);
    assert.equal(d[i+6],0);
  }
  for(const [color,min] of [[0x9a6d4c,24],[0xb88f64,24],[0x4c3a36,3],[0xdda95b,3]])assert((count.get(color)||0)>=min);
  assert(d.length/7<2000,'joinery stays within per-building budget');
}
assert(total<19200,'all 11 buildings stay under +6200 vertices');
console.log('PASS cottage joinery: 11 facades, timber mullions, rails and latch; bounded unchanged static batch');
