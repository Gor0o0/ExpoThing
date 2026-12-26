const assert=require('node:assert/strict');
const now=process.argv[2],prev=process.argv[3],{riteTwinLanceProfile,drawRite}=require(now+'/empyrea.js'),{Mesh}=require(now+'/mesh.js');
const old=prev&&require(prev+'/empyrea.js'),OldMesh=prev&&require(prev+'/mesh.js').Mesh;
for(const a of [.01,.1,.5,1])for(let i=0;i<=100;i++){
 const p=riteTwinLanceProfile(i/100,a);assert(p.spread>0&&p.spread<=.29+1e-8&&p.core>0&&p.core<p.spread&&p.power>=0&&p.power<=a);
 if(i===100)assert(p.power>.8*a);
}
let changed=0,peak=0,total=0,oldPeak=0,oldTotal=0,checked=0;
for(const angle of [0,Math.PI/2,Math.PI,-Math.PI/2])for(const len of [6.5,8,10])for(const rise of [-1,0,1.4])for(const beat of [0,1,2])for(let i=0;i<=85;i++){
 const e={id:1,x:14+Math.sin(angle)*len,y:3+rise,z:28+Math.cos(angle)*len,angle,rite:{type:'beam',strength:1,beat,caster:[14,3,28]}},m=new Mesh();drawRite(m,e,i/100);const d=m.finish();assert(d.every(Number.isFinite));checked++;
 if(beat===0){peak=Math.max(peak,d.length/7);total+=d.length/7;}
 for(let j=0;j<d.length;j+=7){const dx=d[j]-14,dz=d[j+2]-28,f=dx*Math.sin(angle)+dz*Math.cos(angle),side=dx*Math.cos(angle)-dz*Math.sin(angle);assert(f>=-1.0&&f<=len+.9&&Math.abs(side)<1.9,[beat,i,f,side]);}
 if(i===85)assert.equal(d.length,0);
 if(old){const b=new OldMesh();old.drawRite(b,e,i/100);const o=b.finish();assert(d.length<=o.length,[beat,i,d.length,o.length]);if(beat===0){oldPeak=Math.max(oldPeak,o.length/7);oldTotal+=o.length/7;}
 if(d.length!==o.length||d.some((v,i)=>v!==o[i])){changed++;assert(beat===0&&i>2&&i<59,[beat,i]);}else if(beat!==0||i>=59)assert.deepEqual(d,o);
 }
}
if(old)assert(changed>0&&peak<=oldPeak&&total<oldTotal);
console.log('PASS twin first normal lances, same other beats/expiry/range, peak',oldPeak,peak,'total',oldTotal,total,'changed',changed,'checked',checked);
