const assert=require('node:assert/strict');
const {leadingCrossMaterial,drawStroke}=require(process.argv[2]+'/duel.js');
const {Mesh}=require(process.argv[2]+'/mesh.js');
for(let i=0;i<120;i++){
 const p=leadingCrossMaterial(i/120);assert(Object.values(p).every(Number.isFinite));
 assert(p.width>.45&&p.width<=1.05&&p.inner>=.24&&p.inner<=.32&&p.shoulder>=.4&&p.shoulder<=.55&&p.edgeScale>=1.04&&p.edgeScale<=1.26);
}
assert(leadingCrossMaterial(.08).width>leadingCrossMaterial(.4).width+.25);
for(const combo of [1,2,3,4])for(let i=0;i<150;i++){const m=new Mesh();drawStroke(m,{id:5,time:0,combo,kind:'slash',x:0,y:2,z:0,angle:0},i/100);const d=m.finish();assert(d.length%21===0&&d.every(Number.isFinite));}
console.log('PASS leading diagonal narrows and peels as broad return crosses, bounded profile and finite all combo geometry');
