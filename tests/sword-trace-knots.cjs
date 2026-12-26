const assert=require('node:assert/strict');
const {WindGeometry}=require(process.argv[2]+'/effects.js');
const geo=new WindGeometry(true),stable=new WindGeometry();
let minCalls=0,raw=Math.min;
let visible=0,peak=0;
try{
 Math.min=(...args)=>{minCalls++;return raw(...args)};
 for(let i=0;i<80;i++){
  const t=i/60,a=t*11,chain=i<40?1:2;
  const h=[12+.18*Math.sin(a),1.3+.11*Math.cos(a),-27+.13*Math.cos(a)];
  const tip=[h[0]+1.6*Math.cos(a),h[1]+.5*Math.sin(a*.7),h[2]+1.6*Math.sin(a)];
  const weight=.35+.65*Math.sin(i*.17)**2;
  for(const g of [geo,stable])g.sampleSword(t,chain,h,tip,weight);
  const x=geo.build(t,[]),y=stable.build(t,[]);
  assert.deepEqual(x,y);assert(x.every(Number.isFinite));assert.equal(geo.solidData().length,0);
  if(x.length)visible++;
  peak=Math.max(peak,x.length/7);
 }
}finally{Math.min=raw;}
assert(visible>60&&peak>100);assert(minCalls<150000,'shared knot interpolation budget regressed');
assert.equal(geo.build(5,[]).length,0,'old trace must expire');
geo.reset();geo.sampleSword(6,1,[0,1,0],[1,1,0]);geo.sampleSword(6.03,2,[0,1,0],[0,1,1]);
assert.equal(geo.build(6.03,[]).length,0,'separate attack chains must not bridge');
geo.reset();geo.sampleSword(7,1,[0,1,0],[1,1,0]);geo.sampleSword(7.2,1,[0,1,0],[0,1,1]);
assert.equal(geo.build(7.2,[]).length,0,'time gap must not bridge');
console.log('PASS sword trace shared-knot budget, streaming parity, finite geometry, chain and time discontinuities, expiry');
