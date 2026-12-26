'use strict';
const {Buffer}=require("node:buffer");
const assert=require('node:assert/strict');
const now=process.argv[2],before=process.argv[3]??now;
const {drawRite}=require(now+'/empyrea.js'),{Mesh}=require(now+'/mesh.js');
const {drawRite:old}=require(before+'/empyrea.js'),{Mesh:OldMesh}=require(before+'/mesh.js');
const m=new Mesh(),o=new OldMesh(),sin=Math.sin,cos=Math.cos;
let n=0,refs=0,oldTrig=0,newTrig=0,other=0,peak=0,peakTrig=0,calls=0;
function evaluate(draw,mesh,event,t){
 mesh.clear();calls=0;
 Math.sin=x=>{calls++;return sin(x);};Math.cos=x=>{calls++;return cos(x);};
 try{draw(mesh,event,t);}finally{Math.sin=sin;Math.cos=cos;}
 return [Buffer.from(mesh.finish().buffer,mesh.finish().byteOffset,mesh.finish().byteLength),calls];
}
const es=[];
for(const [x,y,z,angle] of [[22,3,28,Math.PI/2],[-29,11,45,-.76],[.01,-1.7,-.5,0],[1e4,2,-1e4,5.9]])for(let k=1;k<=3;k++)es.push({id:k,x,y,z,angle,rite:{type:'oath',strength:k}});
for(const e of es)for(let i=0;i<=230;i++){
 const age=i/100,[a,ac]=evaluate(old,o,e,age),[b,bc]=evaluate(drawRite,m,e,age);
 assert(a.equals(b),{e,age});assert(m.finish().every(Number.isFinite));
 assert.equal(b.length%84,0);if(age===2.3)assert.equal(b.length,0);
 assert(bc<=ac,{age,ac,bc});
 n++;refs+=b.length/28;oldTrig+=ac;newTrig+=bc;peak=Math.max(peak,b.length/28);peakTrig=Math.max(peakTrig,bc);
}
assert(peak>1500&&peak<11100);assert(peakTrig<8000,peakTrig);
if(now!==before)assert(newTrig<oldTrig*.65,{oldTrig,newTrig});
for(const k of ['beam','red','yellow','blue','prayer','ripple','purity','chaos','domain'])for(const age of [.05,.25,.5,.75,1,1.3,1.5,2,3]){
 const e={id:1,x:22,y:3,z:28,angle:Math.PI/2,rite:{type:k,strength:1,color:2}};
 const [a,ac]=evaluate(old,o,e,age),[b,bc]=evaluate(drawRite,m,e,age);assert(a.equals(b),{k,age});assert.equal(ac,bc);other++;
}
console.log('PASS',n,'Oath exact Float32 frame pairs;',refs,'refs summed; peak',peak,'sin/cos',oldTrig,'->',newTrig,'peak new',peakTrig,';',other,'unchanged non-Oath controls');
