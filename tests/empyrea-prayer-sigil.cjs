const assert=require('node:assert/strict');
const now=process.argv[2],prev=process.argv[3],{ritePrayerSigilTurn,drawRite}=require(now+'/empyrea.js'),{Mesh}=require(now+'/mesh.js');
const old=prev&&require(prev+'/empyrea.js'),OldMesh=prev&&require(prev+'/mesh.js').Mesh;
assert(ritePrayerSigilTurn(2,1)>ritePrayerSigilTurn(1,1));
assert(ritePrayerSigilTurn(2,-1)<ritePrayerSigilTurn(1,-1));
let changed=0,peakold=0,peaknew=0,totalold=0,totalnew=0;
for(const fadeAge of [undefined,.8,2,4.7])for(const angle of [0,Math.PI/2,Math.PI,-Math.PI/2])for(let i=0;i<=525;i++){
 const e={id:1,x:22,y:3,z:28,angle,rite:{type:'prayer',strength:0,fadeAge}},m=new Mesh();drawRite(m,e,i/100);const d=m.finish();assert(d.every(Number.isFinite));
 peaknew=Math.max(peaknew,d.length/7);totalnew+=d.length/7;
 for(let j=0;j<d.length;j+=7)assert(Math.hypot(d[j]-22,d[j+2]-28)<3.8&&d[j+1]>=3&&d[j+1]<5.9);
 if(old){const b=new OldMesh();old.drawRite(b,e,i/100);const o=b.finish();assert(d.length<=o.length,[fadeAge,angle,i,d.length,o.length]);peakold=Math.max(peakold,o.length/7);totalold+=o.length/7;if(d.length!==o.length||d.some((v,i)=>v!==o[i]))changed++;}
}
if(old)assert(changed>0&&totalnew<totalold);
console.log('PASS Prayer seal rotating crystals, no count growth peak',peakold,peaknew,'total',totalold,totalnew,'changed',changed);
