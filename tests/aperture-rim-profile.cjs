const assert=require('node:assert/strict');
const path=process.argv[2],{apertureRimProfile,apertureMaterial,apertureCompression,gateBeat,drawStroke}=require(path+'/duel.js'),{Mesh}=require(path+'/mesh.js'),{height}=require(path+'/island.js');
for(const side of [-1,1])for(let i=0;i<120;i++){
 const age=i/100,p=apertureRimProfile(age,side),b=gateBeat(age),m=apertureMaterial(age,side),c=apertureCompression(age,side);
 assert(Object.values(p).every(Number.isFinite));
 assert(p.outer>=1.26+.26*b.turn-1e-12&&p.outer<=1.26+.26*b.turn+.12+1e-12);
 assert(p.outerDepth<=0&&p.outerDepth>=-.22-1e-12&&p.innerDepth>=0&&p.innerDepth<=.16+1e-12);
 assert(p.inner>=.64-1e-12&&p.inner<=.71+1e-12&&p.silver<=m.energy+1e-12&&p.innerLight===c.energy);
}
assert(apertureRimProfile(.14,-1).outerWidth>apertureRimProfile(.33,-1).outerWidth);
assert(apertureRimProfile(.235,1).silver>apertureRimProfile(.235,-1).silver);
let count=0,total=0,max=0;
for(const [x,z] of [[3,8],[-2,-30],[-34,-56]])for(const angle of [0,.61,Math.PI,4.7])for(const elevation of [0,6])for(let i=0;i<120;i++){
 const t=i/100,ev={id:20,kind:'slash',combo:3,preparedAt:0,time:.49,x,z,y:height(x,z)+elevation,angle},m=new Mesh();
 drawStroke(m,ev,t);const data=m.finish();assert(data.every(Number.isFinite));const refs=data.length/7;assert(refs<=10704);count++;total+=refs;max=Math.max(max,refs);
}
assert.equal(count,2880);assert.equal(total,22417632);assert.equal(max,10704);
console.log('PASS opposite aperture rims, exact third-strike lifetime / mesh peak and total across 2880 frames');
