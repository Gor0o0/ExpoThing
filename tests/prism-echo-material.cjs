const assert=require('node:assert/strict');
const {prismEchoMaterial,prismEchoBeat,prismReboundBeat,drawStroke}=require(process.argv[2]+'/duel.js');
const {Mesh}=require(process.argv[2]+'/mesh.js');
const {height}=require(process.argv[2]+'/island.js');
for(const layer of [1,2]){
 const a=prismEchoMaterial(.425+.085*layer,layer),b=prismEchoMaterial(.56+.085*layer,layer),c=prismEchoMaterial(1.02,layer);
 assert(b.inner<a.inner&&b.edge>a.edge&&b.bevel>a.bevel&&c.inner>=b.inner);assert.notEqual(a.rim,b.rim);
 for(let i=0;i<120;i++){const t=i/100,p=prismEchoMaterial(t,layer),q=prismEchoBeat(t,layer);assert(Object.values(p).every(Number.isFinite)&&p.inner>=.64&&p.inner<=.84&&p.edge>=.043&&p.edge<=.0771&&p.bevel<=.84);assert(q.extent<1&&q.power>=0&&q.power<=1);}
}
const main=prismReboundBeat(.7),e1=prismEchoBeat(.7,1),e2=prismEchoBeat(.7,2);assert(main.height>e1.height&&e1.height>e2.height&&main.extent>e1.extent&&e1.extent>e2.extent);
for(const angle of [0,.61,Math.PI,4.7])for(const elevation of [0,6])for(let i=0;i<120;i++){
 const t=i/100,x=-2,z=-30,m=new Mesh();drawStroke(m,{id:20,kind:'slash',combo:4,preparedAt:0,time:.55,x,z,y:height(x,z)+elevation,angle},t);const v=m.finish();assert(v.every(Number.isFinite)&&v.length/7<=12468);if(t>=1.18)assert.equal(v.length,0);
}
console.log('PASS fourth strike rising echoes broaden and brighten on their separate launch beats; staggered height, original bounded budget and expiry');
