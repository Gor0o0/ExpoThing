const assert=require('node:assert/strict');
const dir=process.argv[2],I=require(dir+'/island.js'),raw=I.height;
const P=require(dir+'/placement.js'),{EffectHeightMemo,withEffectHeightMemo,effectTerrainHeight}=P;
const memo=new EffectHeightMemo();
const points=[[0,0],[-0,0],[0,-0],[-0,-0],[-26,-58.8],[64.4,-29.3],[-12.15,-30.3],[NaN,0],[Infinity,0]];
let seed=17;for(let i=0;i<5000;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const x=seed/4294967296*200-95;seed=(Math.imul(seed,1664525)+1013904223)>>>0;const z=seed/4294967296*150-75;points.push([x,z]);}
for(let run=0;run<2;run++)withEffectHeightMemo(memo,()=>{for(const [x,z] of points){assert(Object.is(effectTerrainHeight(x,z),raw(x,z)));assert(Object.is(effectTerrainHeight(x,z),raw(x,z)));}});
// Bounded collisions never alias different coordinate pairs; even +0/-0
// compare exactly. A new build and nested/throwing scopes restore direct
// reads, preventing stale samples when reused on another frame or view.
let calls=0,generation=10;I.height=(x,z)=>{calls++;return generation+(Object.is(x,-0)?1:0)+(Object.is(z,-0)?2:0)+x*.001+z*.01;};
try{
 const m=new EffectHeightMemo(),n=new EffectHeightMemo();
 assert.equal(effectTerrainHeight(0,0),10);assert.equal(effectTerrainHeight(0,0),10);assert.equal(calls,2);
 withEffectHeightMemo(m,()=>{
  const before=calls;assert.equal(effectTerrainHeight(0,0),10);assert.equal(effectTerrainHeight(0,0),10);assert.equal(calls,before+1);
  assert.equal(effectTerrainHeight(-0,0),11);assert.equal(effectTerrainHeight(0,-0),12);assert.equal(effectTerrainHeight(-0,-0),13);
  const value=effectTerrainHeight(1,2),prior=calls;
  assert.throws(()=>withEffectHeightMemo(n,()=>{assert.equal(effectTerrainHeight(1,2),value);throw Error('test nested restoration');}));
  assert.equal(calls,prior+1);assert.equal(effectTerrainHeight(1,2),value);assert.equal(calls,prior+1);
 });
 generation=20;withEffectHeightMemo(m,()=>assert.equal(effectTerrainHeight(0,0),20));
 const before=calls;assert.equal(effectTerrainHeight(0,0),20);assert.equal(effectTerrainHeight(0,0),20);assert.equal(calls,before+2);
}finally{I.height=raw;}
console.log('PASS exact bounded effect terrain memo, 5009 samples twice, signed zero, non-finite fallback, collisions, per-build invalidation, nested/error scope restoration; gameplay direct sampler unaffected');
