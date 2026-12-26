const assert=require('node:assert/strict');
const now=process.argv[2],prev=process.argv[3],{ritePalmBloomCue,ritePalmGlyph,riteSignatureIntro,drawRite}=require(now+'/empyrea.js'),{Mesh}=require(now+'/mesh.js');
const old=prev&&require(prev+'/empyrea.js'),OldMesh=prev&&require(prev+'/mesh.js').Mesh;
const mesh=ritePalmGlyph().finish();assert(mesh.every(Number.isFinite));
let ymin=9,ymax=-9,xzmax=0,front=0,back=0;
for(let i=0;i<mesh.length;i+=7){ymin=Math.min(ymin,mesh[i+1]);ymax=Math.max(ymax,mesh[i+1]);xzmax=Math.max(xzmax,Math.hypot(mesh[i],mesh[i+2]));if(mesh[i+2]>.5&&mesh[i+1]>.3)front++;if(mesh[i+2]<-.5&&mesh[i+1]>.3)back++;}
assert(ymin>-.15&&ymax>1.15&&ymax<1.3&&xzmax<1.1&&front>0&&back>0);
for(let i=-20;i<=230;i++){
 const age=i/100,p=riteSignatureIntro(age),a=ritePalmBloomCue(age,p.palm),next=ritePalmBloomCue(age+.01,riteSignatureIntro(age+.01).palm);
 assert(a.width>=.14&&a.width<=.43&&a.height>.04&&a.height<=.43);assert(Math.abs(a.width-next.width)<.05&&Math.abs(a.height-next.height)<.06);
 if(old){assert.deepEqual(p,old.riteSignatureIntro(age));if(i>=0){const e={id:1,x:22,y:3,z:28,angle:Math.PI/2,rite:{type:'domain',strength:0}},m=new Mesh(),n=new OldMesh();drawRite(m,e,age);old.drawRite(n,e,age);assert.deepEqual(m.finish(),n.finish());}}
}
assert(ritePalmBloomCue(.3,1).height>ritePalmBloomCue(.1,1).height);
if(old){const a=old.ritePalmGlyph().finish();assert(mesh.length<a.length);console.log('old/new uploaded static refs',a.length/7,mesh.length/7);}
console.log('PASS actual 3D original palm crystal, bounded vertical unfolding, unchanged intro/camera envelope and exact remote Domain mesh');
