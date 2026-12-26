const assert=require('node:assert/strict');
const base=process.argv[2],old=process.argv[3],{ritePurityRainCue,drawRite}=require(base+'/empyrea.js'),{Mesh}=require(base+'/mesh.js');
const original=old&&require(old+'/empyrea.js'),OldMesh=old&&require(old+'/mesh.js').Mesh;
for(let i=0;i<7;i++)for(let k=0;k<3;k++){
 for(let j=0;j<149;j++){const a=ritePurityRainCue(j/100,i,k),b=ritePurityRainCue((j+1)/100,i,k);assert(a.head>=0&&a.tail>=a.head&&a.tail<=1&&a.alpha>=0&&a.alpha<=1);if(b.head<a.head)assert(b.tail<=a.tail);else assert(a.head<.02&&b.head>.98);}
}
let peakOld=0,peakNew=0,sumOld=0,sumNew=0;
for(const angle of [0,Math.PI/2,Math.PI,-Math.PI/2])for(const elevation of [-1,0,1.4])for(let i=0;i<=150;i++){
 const e={id:5,x:18,y:3+elevation,z:-32,angle,rite:{type:'purity',strength:2}},m=new Mesh();drawRite(m,e,i/100);const d=m.finish();assert(d.every(Number.isFinite));
 for(let j=0;j<d.length;j+=7)assert(Math.hypot(d[j]-18,d[j+2]+32)<5.6&&d[j+1]>=e.y-.45&&d[j+1]<e.y+8.2);
 peakNew=Math.max(peakNew,d.length/7);sumNew+=d.length/7;
 if(original){const a=new OldMesh();original.drawRite(a,e,i/100);const b=a.finish();assert(d.length<=b.length);peakOld=Math.max(peakOld,b.length/7);sumOld+=b.length/7;}
 if(i===150)assert.equal(d.length,0);
}
if(original)assert(peakNew<peakOld&&sumNew<sumOld);
console.log('PASS downward rain packets, remote bounded splash, no added references; peak',peakOld,peakNew,'aggregate',sumOld,sumNew);
