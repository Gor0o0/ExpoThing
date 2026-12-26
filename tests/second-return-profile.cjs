const assert=require('node:assert/strict');
const {secondReturnProfile,secondReturnBeat,secondReturnLoop}=require(process.argv[2]+'/duel.js');
const {Mesh}=require(process.argv[2]+'/mesh.js');
const {height}=require(process.argv[2]+'/island.js');
const b=secondReturnBeat(.19),middle=secondReturnProfile(.40,b.head,b.tail);
assert(middle.width>.24&&middle.width<.56&&middle.edge>.035);
assert(secondReturnProfile(0,b.head,b.tail).width===0);
assert(secondReturnProfile(1,b.head,b.tail).width<1e-10);
for(const angle of [0,.61,Math.PI,4.7])for(const elevation of [0,6])for(let i=0;i<49;i++){
 const age=i/100,f=secondReturnBeat(age);
 for(let j=0;j<=48;j++){const v=secondReturnProfile(j/48,f.head,f.tail);assert(Object.values(v).every(n=>Number.isFinite(n)&&n>=0&&n<=1));}
 const m=new Mesh();secondReturnLoop(m,{id:20,kind:'slash',combo:2,time:0,x:3,z:8,y:height(3,8)+elevation,angle},age);
 const d=m.finish();assert(d.every(Number.isFinite)&&d.length<50000);if(age>=.48||age<=.05)assert.equal(d.length,0);
}
console.log('PASS: lower travelling return ribbon broadens and feathers at both tips; finite bounds and original expiry');
