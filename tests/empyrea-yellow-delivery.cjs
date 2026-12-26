const assert=require('node:assert/strict');
const now=process.argv[2],prev=process.argv[3],{riteYellowDeliveryVane,drawRite}=require(now+'/empyrea.js'),{Mesh}=require(now+'/mesh.js');
const old=prev&&require(prev+'/empyrea.js'),OldMesh=prev&&require(prev+'/mesh.js').Mesh;
for(const shift of [0,1/3,2/3,1])for(const side of [-1,1])for(let i=0;i<=100;i++){
 const q=i/100,a=riteYellowDeliveryVane(q,shift,side,1),b=riteYellowDeliveryVane(q,shift,side,-.7);
 assert(a.every(Number.isFinite)&&b.every(Number.isFinite));assert(Math.abs(a[0])<=.34+1e-8&&Math.abs(a[1])<=.13+1e-8&&a[2]===0);
 if(i===0||i===100)assert(Math.hypot(...a)<1e-8&&Math.hypot(...b)<1e-8);
 if(i===50)assert(Math.hypot(...a)>.22&&Math.sign(a[0])===side&&Math.sign(b[0])===-side);
}
let changed=0,peak=0,total=0,oldPeak=0,oldTotal=0,checked=0;
for(const angle of [0,Math.PI/2,Math.PI,-Math.PI/2])for(const len of [6.5,8,10])for(const rise of [-1,0,1.4])for(let i=0;i<=85;i++){
 const e={id:1,x:14+Math.sin(angle)*len,y:3+rise,z:28+Math.cos(angle)*len,angle,rite:{type:'yellow',strength:1,caster:[14,3,28],travelAngle:angle+Math.PI}},m=new Mesh();drawRite(m,e,i/100);const d=m.finish();assert(d.every(Number.isFinite));checked++;
 peak=Math.max(peak,d.length/7);total+=d.length/7;
 for(let j=0;j<d.length;j+=7){const dx=d[j]-14,dz=d[j+2]-28,f=dx*Math.sin(angle)+dz*Math.cos(angle),side=dx*Math.cos(angle)-dz*Math.sin(angle);assert(f>=-3.1&&f<=len+3.2&&Math.abs(side)<3.2,[i,f,side]);}
 if(i===85)assert.equal(d.length,0);
 if(old){const b=new OldMesh();old.drawRite(b,e,i/100);const o=b.finish();assert(d.length<=o.length,[i,d.length,o.length]);oldPeak=Math.max(oldPeak,o.length/7);oldTotal+=o.length/7;
 if(d.length!==o.length||d.some((v,i)=>v!==o[i])){changed++;assert(i>2&&i<56,i);}
 else if(i>=56)assert.deepEqual(d,o);
 }
}
if(old)assert(changed>0&&peak<=oldPeak&&total<oldTotal);
console.log('PASS folded Yellow delivery vanes, old late crown exact, same expiry/range, peak',oldPeak,peak,'total',oldTotal,total,'changed',changed,'checked',checked);
