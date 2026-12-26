const assert=require('node:assert/strict');
const {returningVeilContour,returningVeilBeat,drawStroke}=require(process.argv[2]+'/duel.js');
const {Mesh}=require(process.argv[2]+'/mesh.js');
const {height}=require(process.argv[2]+'/island.js');
for(let i=0;i<101;i++){
 const t=i/100,a=returningVeilContour(.25,t),b=returningVeilContour(.75,t);
 assert(a.spread>b.spread+.25&&a.sag>b.sag+.12);
 assert(returningVeilContour(0,t).sag===0&&returningVeilContour(1,t).sag<1e-10);
 for(let j=0;j<=100;j++){
  const p=returningVeilContour(j/100,t);
  assert(Object.values(p).every(Number.isFinite)&&p.envelope>=0&&p.envelope<=1&&p.spread>=.36&&p.spread<=1.13&&Math.abs(p.twist)<=1&&p.sag>=0&&p.sag<=.85);
 }
}
assert(returningVeilBeat(.045).power===0&&returningVeilBeat(.46).power===0);
for(const angle of [0,.71,Math.PI,4.7])for(const elevation of [0,6])for(let i=0;i<90;i++){
 const m=new Mesh();drawStroke(m,{id:5,time:0,combo:2,kind:'slash',x:3,z:8,y:height(3,8)+elevation,angle},i/100);
 const d=m.finish();assert(d.length%21===0&&d.every(Number.isFinite));
}
console.log('PASS: lower shoulder rolls out and down with tapered ends; original envelope and finite world-space geometry');
