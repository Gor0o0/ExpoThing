const assert=require('node:assert/strict');
const now=process.argv[2],prev=process.argv[3],{riteOathShaftWidths,drawRite}=require(now+'/empyrea.js'),{Mesh}=require(now+'/mesh.js');
const old=prev&&require(prev+'/empyrea.js'),OldMesh=prev&&require(prev+'/mesh.js').Mesh;
assert(riteOathShaftWidths(.2,.19,0)[0]<.12);
assert(riteOathShaftWidths(.62,.19,0)[0]>.34);
assert(riteOathShaftWidths(.2,.19,0)[2]<.03);
let changed=0,peak=0,total=0;
for(const strength of [0,1,2,3])for(const angle of [0,Math.PI/2,Math.PI,-Math.PI/2])for(let i=0;i<=230;i++){
 const e={id:1,x:22,y:3,z:28,angle,rite:{type:'oath',strength}},m=new Mesh();drawRite(m,e,i/100);const d=m.finish();assert(d.every(Number.isFinite));
 peak=Math.max(peak,d.length/7);total+=d.length/7;
 if(old){const b=new OldMesh();old.drawRite(b,e,i/100);const o=b.finish();assert.equal(d.length,o.length,[strength,angle,i]);if(d.some((v,i)=>v!==o[i]))changed++;}
 if(i===230)assert.equal(d.length,0);
}
if(old)assert(changed>0);
console.log('PASS Oath shafts same reference count each frame, peak',peak,'total',total,'changed samples',changed);
