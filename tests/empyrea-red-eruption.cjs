const assert=require('node:assert/strict');
const now=process.argv[2],prev=process.argv[3],{riteRedEruptionCue,riteRedCue,drawRite}=require(now+'/empyrea.js'),{Mesh}=require(now+'/mesh.js');
const old=prev&&require(prev+'/empyrea.js'),OldMesh=prev&&require(prev+'/mesh.js').Mesh;
assert.equal(riteRedEruptionCue(.43,0).height,0);assert(riteRedEruptionCue(.50,0).height>riteRedEruptionCue(.50,1).height);assert(riteRedEruptionCue(.57,0).height>3.1);assert.equal(riteRedEruptionCue(.78,0).alpha,0);
let peakOld=0,peakNew=0,sumOld=0,sumNew=0,prefix=0,suffix=0,changed=0;
for(const a of [0,Math.PI/2,Math.PI,-Math.PI/2])for(const range of [6.5,8,10])for(const rise of [-1,0,1.4])for(let i=0;i<=85;i++){
 const e={id:1,x:14+Math.sin(a)*range,y:3+rise,z:28+Math.cos(a)*range,angle:a,rite:{type:'red',strength:1,caster:[14,3,28]}};
 const m=new Mesh();drawRite(m,e,i/100);const d=m.finish();assert(d.every(Number.isFinite));
 for(let j=0;j<d.length;j+=7){const dx=d[j]-e.x,dz=d[j+2]-e.z;assert(dx*Math.sin(a)+dz*Math.cos(a)<3.3&&Math.abs(dx*Math.cos(a)-dz*Math.sin(a))<3.3);}
 peakNew=Math.max(peakNew,d.length/7);sumNew+=d.length/7;
 if(old){const b=new OldMesh();old.drawRite(b,e,i/100);const o=b.finish();assert(d.length<=o.length,[i,d.length,o.length]);peakOld=Math.max(peakOld,o.length/7);sumOld+=o.length/7;
  let k=0;while(k<d.length&&k<o.length&&d[k]===o[k])k++;prefix+=Math.floor(k/7);
  let t=0;while(t<d.length-k&&t<o.length-k&&d[d.length-1-t]===o[o.length-1-t])t++;suffix+=Math.floor(t/7);
  if(k<d.length||k<o.length){changed++;assert(riteRedCue(i/100).column>.003&&i>43&&i<77);}
 }
 if(i===85)assert.equal(d.length,0);
}
if(old)assert(peakNew<=peakOld&&sumNew<sumOld&&changed>0);
console.log('PASS distinct ascending Red eruption, target footprint and expiry unchanged, peak',peakOld,peakNew,'aggregate',sumOld,sumNew,'unchanged prefix/suffix',prefix,suffix,'changed',changed);
