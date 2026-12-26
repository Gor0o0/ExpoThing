const assert=require('node:assert/strict');
const now=process.argv[2],prev=process.argv[3],{riteChaosArchPoint,riteChaosStages,drawRite}=require(now+'/empyrea.js'),{Mesh}=require(now+'/mesh.js');
const old=prev&&require(prev+'/empyrea.js'),OldMesh=prev&&require(prev+'/mesh.js').Mesh;
for(const age of [.08,.12,.3,.6,.95,1.1])for(const index of [0,1])for(let i=0;i<=100;i++){
 const q=i/100,p=riteChaosArchPoint(age,index,q,0),inside=riteChaosArchPoint(age,index,q,1),outside=riteChaosArchPoint(age,index,q,-.21);
 assert(p.every(Number.isFinite)&&inside.every(Number.isFinite)&&outside.every(Number.isFinite));
 assert(Math.hypot(p[0]-inside[0],p[1]-inside[1],p[2]-inside[2])<.7);
 if(i===50)assert(inside[1]<p[1]&&outside[1]>p[1]);
}
let peakOld=0,peakNew=0,sumOld=0,sumNew=0,prefix=0,suffix=0,changed=0;
for(const angle of [0,Math.PI/2,Math.PI,-Math.PI/2])for(const rise of [-1,0,1.4])for(let i=0;i<=150;i++){
 const e={id:1,x:22,y:3+rise,z:28,angle,rite:{type:'chaos',strength:2}},m=new Mesh();drawRite(m,e,i/100);const d=m.finish();assert(d.every(Number.isFinite));
 for(let j=0;j<d.length;j+=7)assert(Math.hypot(d[j]-e.x,d[j+2]-e.z)<8.6);
 peakNew=Math.max(peakNew,d.length/7);sumNew+=d.length/7;
 if(old){const b=new OldMesh();old.drawRite(b,e,i/100);const o=b.finish();assert(d.length<=o.length,[i,d.length,o.length]);peakOld=Math.max(peakOld,o.length/7);sumOld+=o.length/7;
  let k=0;while(k<d.length&&k<o.length&&d[k]===o[k])k++;prefix+=Math.floor(k/7);
  let t=0;while(t<d.length-k&&t<o.length-k&&d[d.length-1-t]===o[o.length-1-t])t++;suffix+=Math.floor(t/7);
  if(k<d.length||k<o.length){changed++;const s=riteChaosStages(i/100);assert(s.arch*.76>=.003);}
 }
 if(i===150)assert.equal(d.length,0);
}
if(old)assert(peakNew<=peakOld&&sumNew<sumOld&&changed>0);
console.log('PASS folded Chaos arches, original footprint/lifetime, peak',peakOld,peakNew,'aggregate',sumOld,sumNew,'unchanged prefix/suffix',prefix,suffix,'changed',changed);
