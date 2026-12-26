const assert=require('node:assert/strict');
const now=process.argv[2],prev=process.argv[3],{riteDomainFinalSweep,drawRite}=require(now+'/empyrea.js'),{Mesh}=require(now+'/mesh.js');
const old=prev&&require(prev+'/empyrea.js'),OldMesh=prev&&require(prev+'/mesh.js').Mesh;
for(let k=0;k<3;k++)for(let i=0;i<=80;i++)for(let j=0;j<=10;j++){
 const q=j/10,age=i/100,spread=3.1,p=riteDomainFinalSweep(k,q,0,age,spread),l=riteDomainFinalSweep(k,q,-1,age,spread),r=riteDomainFinalSweep(k,q,1,age,spread);
 for(const a of [p,l,r]){assert(a.every(Number.isFinite));assert(Math.hypot(a[0],a[2])<3.2&&a[1]>=.19&&a[1]<1.20);}
 if(j===0||j===10)assert(Math.hypot(...l.map((v,i)=>v-r[i]))<1e-8);
 if(j===5)assert(Math.hypot(...l.map((v,i)=>v-r[i]))>.35);
}
let changed=0,peak=0,total=0,oldPeak=0,oldTotal=0,checked=0;
for(const domainChoice of [true,false])for(const strength of [1,2,3])for(const color of [0,1,2])for(const angle of [0,Math.PI/2,Math.PI,-Math.PI/2])for(let i=0;i<=80;i++){
 const e={id:1,x:22,y:3,z:28,angle,rite:{type:'ripple',strength,color,...(domainChoice?{domainChoice:true}:{})}},m=new Mesh();drawRite(m,e,i/100);const d=m.finish();assert(d.every(Number.isFinite));checked++;
 const target=domainChoice&&strength===3;
 if(target){peak=Math.max(peak,d.length/7);total+=d.length/7;for(let j=0;j<d.length;j+=7)assert(Math.hypot(d[j]-e.x,d[j+2]-e.z)<4.4&&d[j+1]>2.5&&d[j+1]<5.5);}
 if(old){const b=new OldMesh();old.drawRite(b,e,i/100);const o=b.finish();
  if(target){assert(d.length<=o.length,[i,d.length,o.length]);oldPeak=Math.max(oldPeak,o.length/7);oldTotal+=o.length/7;if(d.length!==o.length||d.some((v,i)=>v!==o[i]))changed++;}
  else assert.deepEqual(d,o);
 }
}
if(old)assert(changed>0&&peak<=oldPeak&&total<=oldTotal);
console.log('PASS final Domain folded crossing sweeps, exact first/second/Prayer, peak',oldPeak,peak,'total',oldTotal,total,'changed',changed,'checked',checked);
