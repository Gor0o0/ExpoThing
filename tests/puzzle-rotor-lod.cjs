const assert=require('node:assert/strict');
const {blenderPuzzleRotor}=require(process.argv[2]+'/models/puzzleRotor.js');
const {nativePuzzleRotor,detailedPuzzleRotor}=require(process.argv[2]+'/models/puzzleRotorLod.js');
const {puzzleRotor}=require(process.argv[2]+'/scenery.js');
const meshes=[puzzleRotor(),blenderPuzzleRotor(),nativePuzzleRotor()].map(x=>x.finish());
assert.deepEqual(meshes.map(x=>x.length/21),[568,636,288]);
for(const raw of meshes){
  const axes=[[],[],[]];
  for(let i=0;i<raw.length;i+=7)for(let k=0;k<3;k++)axes[k].push(raw[i+k]);
  for(let k=0;k<2;k++){assert(Math.abs(Math.max(...axes[k])-.78)<1e-5);assert(Math.abs(Math.min(...axes[k])+.78)<1e-5);}
  assert(Math.max(...axes[2])<=.1161&&Math.min(...axes[2])>=-.0771);
  for(let i=0;i<raw.length;i+=21){
    const u=[0,1,2].map(k=>raw[i+7+k]-raw[i+k]), v=[0,1,2].map(k=>raw[i+14+k]-raw[i+k]);
    assert(Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])>1e-10);
  }
}
for(const [q,inner,outer] of [['high',10,14],['balanced',6.5,9]]){
  assert(detailedPuzzleRotor(q,inner-.1,false));
  assert(!detailedPuzzleRotor(q,outer+.1,true));
  for(let i=0;i<80;i++){
    const d=(inner+outer)/2+Math.sin(i)*.6;
    assert(detailedPuzzleRotor(q,d,true));
    assert(!detailedPuzzleRotor(q,d,false));
  }
}
assert(detailedPuzzleRotor('high',9));assert(!detailedPuzzleRotor('balanced',9));
console.log('PASS: puzzle rotor matching bounds, no degenerate triangles, native budget, quality and hysteresis');
