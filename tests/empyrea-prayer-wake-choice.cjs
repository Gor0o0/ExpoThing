const assert=require('node:assert/strict');
const now=process.argv[2],prev=process.argv[3],{ritePrayerWakePoint,ritePrayerRippleCue,drawRite}=require(now+'/empyrea.js'),{Mesh}=require(now+'/mesh.js');
const old=prev&&require(prev+'/empyrea.js'),OldMesh=prev&&require(prev+'/mesh.js').Mesh;
for(const k of [2,3]){
 const a=ritePrayerWakePoint(2,k,0,0,.4,3.6),b=ritePrayerWakePoint(2,k,1,0,.4,3.6),c=ritePrayerWakePoint(2,k,.5,0,.4,3.6);
 assert(Math.hypot(a[0]+b[0],a[2]+b[2])<1e-8&&Math.hypot(c[0],c[2])<1e-8);
 const y=ritePrayerWakePoint(1,k,.5,0,.4,3.6);assert(Math.hypot(y[0],y[2])>2);
}
let peakOld=0,peakNew=0,sumOld=0,sumNew=0,prefix=0,suffix=0,changed=0;
for(const color of [0,1,2])for(const angle of [0,Math.PI/2,Math.PI,-Math.PI/2])for(let i=0;i<=85;i++){
 const e={id:1,x:22,y:3,z:28,angle,rite:{type:'ripple',strength:1,color}},m=new Mesh();drawRite(m,e,i/100);const d=m.finish();assert(d.every(Number.isFinite));
 for(let j=0;j<d.length;j+=7)assert(Math.hypot(d[j]-e.x,d[j+2]-e.z)<4.25&&d[j+1]>2.55&&d[j+1]<6.55);
 peakNew=Math.max(peakNew,d.length/7);sumNew+=d.length/7;
 if(old){const b=new OldMesh();old.drawRite(b,e,i/100);const o=b.finish();assert.equal(d.length,o.length,[color,i,d.length,o.length]);peakOld=Math.max(peakOld,o.length/7);sumOld+=o.length/7;
  let k=0;while(k<d.length&&k<o.length&&d[k]===o[k])k++;prefix+=Math.floor(k/7);
  let t=0;while(t<d.length-k&&t<o.length-k&&d[d.length-1-t]===o[o.length-1-t])t++;suffix+=Math.floor(t/7);
  if(k<d.length||k<o.length){changed++;assert(color!==0&&ritePrayerRippleCue(i/100).wake>=0);}
  if(color===0)assert.deepEqual(d,o);
  const domain={...e,rite:{...e.rite,domainChoice:true}},dm=new Mesh(),om=new OldMesh();drawRite(dm,domain,i/100);old.drawRite(om,domain,i/100);assert.deepEqual(dm.finish(),om.finish());
 }
 if(i===85)assert.equal(d.length,0);
}
if(old)assert(peakNew===peakOld&&sumNew===sumOld&&changed>0);
console.log('PASS distinct crossing Blue/paired Yellow fronts, Red and Domain mesh byte-exact, same count peak',peakOld,peakNew,'aggregate',sumOld,sumNew,'unchanged prefix/suffix',prefix,suffix,'changed',changed);
