const assert=require('node:assert/strict');
const {prismReboundFlash,prismReboundBeat,drawStroke}=require(process.argv[2]+'/duel.js');
const {Mesh}=require(process.argv[2]+'/mesh.js');
const {height}=require(process.argv[2]+'/island.js');
assert.deepEqual(prismReboundFlash(.46),{pane:0,floor:0});
assert(prismReboundFlash(.57).pane>.98&&prismReboundFlash(.57).floor<.5);
assert(prismReboundFlash(.62).floor>.99&&prismReboundBeat(.62).height>2);
assert.deepEqual(prismReboundFlash(.80),{pane:0,floor:0});
for(const angle of [0,.61,Math.PI,4.7])for(const elevation of [0,6])for(let i=0;i<120;i++){
 const age=i/100,f=prismReboundFlash(age);assert(Object.values(f).every(v=>Number.isFinite(v)&&v>=0&&v<=1));
 const m=new Mesh();drawStroke(m,{id:20,kind:'slash',combo:4,preparedAt:0,time:.55,x:3,z:8,y:height(3,8)+elevation,angle},age);
 const d=m.finish();assert(d.every(Number.isFinite)&&d.length<250000);if(age>=1.18)assert.equal(d.length,0);
}
console.log('PASS: rising prism pane lights before second floor impulse; bounded geometry, all headings/elevations, original expiry');
