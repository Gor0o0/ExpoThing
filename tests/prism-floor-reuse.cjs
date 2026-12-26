const assert=require('node:assert/strict');
const root=process.argv[2],d=require(root+'/duel.js'),p=require(root+'/island.js'),{Mesh}=require(root+'/mesh.js'),{height}=require(root+'/island.js');
function sample(fn,ev,...args){
  const m=new Mesh(),original=p.height;let lookups=0;
  p.height=(...xy)=>{lookups++;return original(...xy);};
  try{fn(m,ev,...args);}finally{p.height=original;}
  const data=m.finish();assert(data.every(Number.isFinite));return {lookups,refs:data.length/7};
}
for(const [x,z] of [[-2,-30],[38,-21],[64,-29],[-34,-56]])for(const angle of [0,.61,Math.PI,4.7]){
  const ground={id:20,kind:'slash',combo:4,preparedAt:0,time:.55,x,z,y:height(x,z),angle};
  const elevated={...ground,y:ground.y+6};
  // Four sectors *45 unique lattice points +2 origin queries; original
  // emission still four sectors *192 independent triangle corners.
  assert.deepEqual(sample(d.prismGroundPatch,ground,3.8,.7),{lookups:182,refs:768});
  assert.deepEqual(sample(d.prismGroundPatch,ground,3.8,.7,2),{lookups:47,refs:192});
  assert.deepEqual(sample(d.prismGroundPatch,elevated,3.8,.7),{lookups:2,refs:12});
  assert.deepEqual(sample(d.prismGroundPatch,ground,3.8,0),{lookups:0,refs:0});
  const wake=sample(d.prismFloorTraces,ground,3.8,.48);
  assert.equal(wake.lookups,218); // 4*4*9 strips +72 independent long traces +2 origin
  assert(wake.refs>0);
  const border=sample(d.prismFloorTraces,elevated,3.8,.48);
  assert.equal(border.lookups,2);assert(border.refs>0&&border.refs<wake.refs);
  assert.deepEqual(sample(d.prismFloorTraces,ground,3.8,0),{lookups:1,refs:0});
}
console.log('PASS prism floor samples reused: contact 192→45 per sector; strip geometry counts preserved; inactive/elevated guards and bounded terrain lookups');
