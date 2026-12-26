const assert=require('node:assert/strict');
const now=process.argv[2],prev=process.argv[3],{riteDomainFirstArch,drawRite}=require(now+'/empyrea.js'),{Mesh}=require(now+'/mesh.js');
const old=prev&&require(prev+'/empyrea.js'),OldMesh=prev&&require(prev+'/mesh.js').Mesh;
assert(riteDomainFirstArch(0,.5,0,.2,3)[1]>2);
assert(riteDomainFirstArch(1,.5,0,.2,3)[1]>2);
assert(riteDomainFirstArch(2,.5,0,.2,3)[1]<1.4);
let changed=0,peak=0,total=0;
for(const domainChoice of [true,false])for(const strength of [1,2,3])for(const color of [0,1,2])for(const angle of [0,Math.PI/2,Math.PI,-Math.PI/2])for(let i=0;i<=80;i++){
 const e={id:1,x:22,y:3,z:28,angle,rite:{type:'ripple',strength,color,...(domainChoice?{domainChoice:true}:{})}},m=new Mesh();drawRite(m,e,i/100);const d=m.finish();assert(d.every(Number.isFinite));
 if(domainChoice&&strength===1){peak=Math.max(peak,d.length/7);total+=d.length/7;for(let j=0;j<d.length;j+=7)assert(Math.hypot(d[j]-e.x,d[j+2]-e.z)<5&&d[j+1]>2.5&&d[j+1]<6);}
 if(old){const b=new OldMesh();old.drawRite(b,e,i/100);const o=b.finish();assert.equal(d.length,o.length);if(domainChoice&&strength===1){if(d.some((v,i)=>v!==o[i]))changed++;}else assert.deepEqual(d,o);}
}
if(old)assert(changed>0);
console.log('PASS first Domain pressure arch; all other Domain/Prayer choices byte-exact; exact reference count peak',peak,'total',total,'changed samples',changed);
