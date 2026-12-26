const assert=require('node:assert/strict');
const now=process.argv[2],prev=process.argv[3],{riteYellowCrownCue,drawRite}=require(now+'/empyrea.js'),{Mesh}=require(now+'/mesh.js');
const old=prev&&require(prev+'/empyrea.js'),OldMesh=prev&&require(prev+'/mesh.js').Mesh;
for(let k=0;k<6;k++){
 const a=riteYellowCrownCue(.25,k),b=riteYellowCrownCue(.44,k),c=riteYellowCrownCue(.57,k),d=riteYellowCrownCue(.69,k);
 assert(b.radius>a.radius&&c.radius<b.radius&&d.radius<c.radius&&d.radius>=.82-1e-8);
 assert(c.theta>b.theta&&d.theta>c.theta&&b.close===0&&d.close===1);
 assert(riteYellowCrownCue(.85,k).a===0);
}
let peakOld=0,peakNew=0,sumOld=0,sumNew=0,prefix=0,changed=0;
for(const angle of [0,Math.PI/2,Math.PI,-Math.PI/2])for(const len of [6.5,8,10])for(const rise of [-1,0,1.4])for(let i=0;i<=85;i++){
 const e={id:1,x:14+Math.sin(angle)*len,y:3+rise,z:28+Math.cos(angle)*len,angle,rite:{type:'yellow',strength:1,caster:[14,3,28],travelAngle:angle+Math.PI}},m=new Mesh();drawRite(m,e,i/100);const d=m.finish();assert(d.every(Number.isFinite));
 peakNew=Math.max(peakNew,d.length/7);sumNew+=d.length/7;
 if(old){const b=new OldMesh();old.drawRite(b,e,i/100);const o=b.finish();assert(d.length<=o.length,[i,d.length,o.length]);peakOld=Math.max(peakOld,o.length/7);sumOld+=o.length/7;
  let k=0;while(k<d.length&&k<o.length&&d[k]===o[k])k++;prefix+=Math.floor(k/7);
  if(k<d.length||k<o.length){changed++;assert(i>46&&i<79);for(let n=Math.floor(k/7)*7;n<d.length;n+=7){assert(Math.hypot(d[n]-e.x,d[n+2]-e.z)<3.2);assert(d[n+1]>e.y-.2&&d[n+1]<e.y+2.7);}}
  else if(i<=46||i>=79)assert.deepEqual(d,o);
 }
 if(i===85)assert.equal(d.length,0);
}
if(old)assert(peakNew<=peakOld&&sumNew<=sumOld&&changed>0);
console.log('PASS inward Yellow return, opening/caster delivery untouched, remote-only geometry, peak',peakOld,peakNew,'aggregate',sumOld,sumNew,'unchanged prefix',prefix,'changed',changed);
