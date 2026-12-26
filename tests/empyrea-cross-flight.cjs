const assert=require('node:assert/strict');
const now=process.argv[2],prev=process.argv[3],{riteCrossFlightPoint,riteProjectile,drawRite}=require(now+'/empyrea.js'),{Mesh}=require(now+'/mesh.js');
const old=prev&&require(prev+'/empyrea.js'),OldMesh=prev&&require(prev+'/mesh.js').Mesh;
for(let i=0;i<=100;i++){
 const u=i/100,a=riteCrossFlightPoint(u,1),b=riteCrossFlightPoint(u,-1);
 assert(Math.abs(a.l+b.l)<1e-10);assert(Math.abs(a.y-b.y-.72*Math.sin(Math.PI*u))<1e-10);assert(a.y>=1.18-1e-8);assert(b.y>=1.18-1e-8);
 if(i===0||i===100)assert(Math.abs(a.y-b.y)<1e-10);
}
assert(riteCrossFlightPoint(.5,1).y-riteCrossFlightPoint(.5,-1).y>.7);
let peakOld=0,peakNew=0,sumOld=0,sumNew=0,prefix=0,changed=0;
for(const beat of [0,1,2])for(const angle of [0,Math.PI/2,Math.PI,-Math.PI/2])for(const len of [.75,6.5,8,10])for(const rise of [-1,0,1.5])for(let i=0;i<=70;i++){
 const e={id:1,x:14+Math.sin(angle)*len,y:3+rise,z:28+Math.cos(angle)*len,angle,rite:{type:'beam',strength:1,beat,caster:[14,3,28]}},m=new Mesh();drawRite(m,e,i/100);const d=m.finish();assert(d.every(Number.isFinite));
 for(let j=0;j<d.length;j+=7){const dx=d[j]-14,dz=d[j+2]-28,f=dx*Math.sin(angle)+dz*Math.cos(angle),side=dx*Math.cos(angle)-dz*Math.sin(angle);assert(f>=-.9&&f<=len+.9&&Math.abs(side)<1.9);}
 if(beat===1){peakNew=Math.max(peakNew,d.length/7);sumNew+=d.length/7;}
 if(old){const b=new OldMesh();old.drawRite(b,e,i/100);const o=b.finish();assert(d.length<=o.length,[beat,i,d.length,o.length]);
  if(beat===1){peakOld=Math.max(peakOld,o.length/7);sumOld+=o.length/7;let k=0;while(k<d.length&&k<o.length&&d[k]===o[k])k++;prefix+=Math.floor(k/7);
   if(k<d.length||k<o.length){changed++;if(riteProjectile(i/100,1,len).alpha<=.003&&riteProjectile(i/100,-1,len).alpha<=.003){assert(o.length-d.length<=12*7);for(let z=6;z<o.length;z+=7)assert(o[z]<.003);}}
   if(i>=70){assert.equal(d.length,0);for(let z=6;z<o.length;z+=7)assert(o[z]<.003);}
  }else assert.deepEqual(d,o);
 }
}
if(old)assert(peakNew<peakOld&&sumNew<sumOld&&changed>0);
console.log('PASS braided second normal flight, first/third byte-exact and contact prefix retained; peak',peakOld,peakNew,'aggregate',sumOld,sumNew,'unchanged prefix',prefix,'changed',changed);
