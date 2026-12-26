const assert=require('node:assert/strict');
const now=process.argv[2],prev=process.argv[3],{riteFieldWeaveWidth,drawRite}=require(now+'/empyrea.js'),{Mesh}=require(now+'/mesh.js');
const old=prev&&require(prev+'/empyrea.js'),OldMesh=prev&&require(prev+'/mesh.js').Mesh;
assert(riteFieldWeaveWidth(.7)>riteFieldWeaveWidth(.2));
let changed=0,peakold=0,peaknew=0,totalold=0,totalnew=0;
for(const a of [0,Math.PI/2,Math.PI,-Math.PI/2])for(const range of [6.5,8,10])for(const rise of [-1,0,1.4])for(let i=0;i<=130;i++){
 const e={id:1,x:14+Math.sin(a)*range,y:3+rise,z:28+Math.cos(a)*range,angle:a,rite:{type:'blue',strength:1,caster:[14,3,28]}};
 const m=new Mesh();drawRite(m,e,i/100);const d=m.finish();assert(d.every(Number.isFinite));
 for(let j=0;j<d.length;j+=7){const dx=d[j]-e.x,dz=d[j+2]-e.z;assert(Math.abs(dx*Math.sin(a)+dz*Math.cos(a))<5.4&&Math.abs(dx*Math.cos(a)-dz*Math.sin(a))<4.0);}
 peaknew=Math.max(peaknew,d.length/7);totalnew+=d.length/7;
 if(old){const b=new OldMesh();old.drawRite(b,e,i/100);const o=b.finish();assert(d.length<=o.length,[i,d.length,o.length]);peakold=Math.max(peakold,o.length/7);totalold+=o.length/7;if(d.length!==o.length||d.some((v,i)=>v!==o[i]))changed++;}
 if(i===130)assert.equal(d.length,0);
}
if(old)assert(changed>0&&totalnew<totalold);
console.log('PASS Blue folded perimeter, same extent and lifetime, geometry peak',peakold,peaknew,'total',totalold,totalnew,'changed',changed);
