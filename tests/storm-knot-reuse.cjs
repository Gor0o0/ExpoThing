const assert=require('node:assert/strict');
const {Mesh}=require(process.argv[2]+'/mesh.js');
const {drawStorm}=require(process.argv[2]+'/storm.js');
const cases=[[0,0],[.10,9144],[.46,13302],[.88,13302],[1.30,10926],[1.48,6948],[1.60,13428],[1.85,21960],[2.10,21960],[2.40,16344],[2.55,4800],[2.70,0]];
const e={kind:'ultimate',id:10,time:0,combo:0,x:2,y:0,z:3,angle:.71};
for(const [t,n] of cases){const m=new Mesh();drawStorm(m,e,t,1,[.25,3.1,-.4]);const a=m.finish();assert.equal(a.length/7,n);assert(a.every(Number.isFinite));for(let i=6;i<a.length;i+=7)assert(a[i]>=0&&a[i]<=1.01);}
// Scratch samples may be reused only inside one frame; reordering casts
// or alternating sides/tips cannot leave stale profile or position data.
const build=(m,e,t,s,tip)=>{m.clear();drawStorm(m,e,t,s,tip);return Array.from(m.finish())};
const m=new Mesh();for(const t of [.1,.88,1.48,1.85,2.1,2.55]){
 const a=build(m,e,t,1,[.25,3.1,-.4]);build(m,{...e,angle:-2.9,y:7},t,-1,undefined);assert.deepEqual(build(m,e,t,1,[.25,3.1,-.4]),a);
}
console.log('PASS storm shared sampling knots retain original geometry budget, bounded opacity, expiry and independent cast/side/tip state');
