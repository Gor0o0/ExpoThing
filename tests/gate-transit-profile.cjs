const assert=require('node:assert/strict');
const {gateTransitProfile,gateTransitBeat,drawStroke}=require(process.argv[2]+'/duel.js');
const {Mesh}=require(process.argv[2]+'/mesh.js');
const {height}=require(process.argv[2]+'/island.js');
const first=gateTransitProfile(0),last=gateTransitProfile(1),mid=gateTransitProfile(.5);
assert(last.shoulder>first.shoulder*10&&last.core>first.core*8);
assert(mid.depth>.13&&first.depth===0&&Math.abs(last.depth)<1e-10);
assert(first.light<mid.light&&last.light===1);
for(let i=-20;i<=120;i++){const p=gateTransitProfile(i/100);assert(Object.values(p).every(Number.isFinite));assert(p.core>0&&p.core<.25&&p.shoulder>0&&p.shoulder<=.89&&p.edgeLight<=.42&&p.depth<=.29&&p.depth>=0);}
assert(gateTransitBeat(.18).dir===1&&gateTransitBeat(.46).dir===-1&&gateTransitBeat(.60).dir===1);
for(const angle of [0,.61,Math.PI,4.7])for(const elevation of [0,6])for(let i=0;i<120;i++){
  const t=i/100,x=-2,z=-30,m=new Mesh();drawStroke(m,{id:20,kind:'slash',combo:3,preparedAt:0,time:.49,x,z,y:height(x,z)+elevation,angle},t);
  const v=m.finish();assert(v.every(Number.isFinite)&&v.length/7<=10704);
}
console.log('PASS: third stroke transit pulse tapers from tail to bright forward shoulder, reverses in world space with existing three beats, finite original geometry budget');
