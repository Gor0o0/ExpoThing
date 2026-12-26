'use strict';
const assert=require('node:assert/strict');
const {Buffer}=require("node:buffer");
const {mat4}=require('gl-matrix');
const root=process.argv[2],before=process.argv[3]??root;
const {Mesh}=require(root+'/mesh.js');
const {drawRite,riteHullVisible}=require(root+'/empyrea.js');
const {clipFrustum}=require(root+'/static-visibility.js');
const {drawRite:old}=require(before+'/empyrea.js');
const {Mesh:OldMesh}=require(before+'/mesh.js');
let frames=0,removed=0,original=0,retained=0,identical=0;
const A=new OldMesh(),B=new Mesh();
const triangles=(data,i)=>Buffer.from(data.buffer,data.byteOffset+i*4,84);
function compare(e,age,clip){
 A.clear();old(A,e,age);B.clear();drawRite(B,e,age,clip);
 const oldData=A.finish(),newData=B.finish();
 original+=oldData.length/7;retained+=newData.length/7;
 let j=0;
 for(let i=0;i<oldData.length;i+=21){
  if(j<newData.length&&triangles(oldData,i).equals(triangles(newData,j))){j+=21;continue;}
  // Exact original float32 triangle, omitted only if all three
  // corners are strictly beyond one homogeneous clipping plane.
  assert(clip.some(([x,y,z,w])=>[i,i+7,i+14].every(k=>w+x*oldData[k]+y*oldData[k+1]+z*oldData[k+2]<0)),{e,age,i});
  removed+=3;
 }
 assert.equal(j,newData.length,'retained triangles must remain byte-identical in original order');
 B.clear();drawRite(B,e,age);
 assert(Buffer.from(A.finish().buffer,A.finish().byteOffset,A.finish().byteLength).equals(Buffer.from(B.finish().buffer,B.finish().byteOffset,B.finish().byteLength)),'ordinary mesh exact');
 if(oldData.length===newData.length)identical++;
 frames++;
}
for(const aspect of [844/390,640/320,.72])for(const angle of [0,.5,1.6,2.4,3.8,5.6])for(const radius of [1.8,3,7,10])for(const age of [.01,.055,.10,.18,.23,.33,.41,.53,.74,.85]){
 const e={id:1,x:10,y:2,z:18,angle,rite:{type:'domain',strength:1}};
 const view=mat4.create(),proj=mat4.create();
 mat4.lookAt(view,[10+Math.sin(angle)*radius,2+radius*.12,18+Math.cos(angle)*radius],[10-Math.sin(angle)*2,3.25,18-Math.cos(angle)*2],[0,1,0]);
 mat4.perspective(proj,.75,aspect,.075,720);mat4.multiply(proj,proj,view);
 compare(e,age,clipFrustum(proj));
}
assert(removed>0&&retained>0&&identical>0);
assert(riteHullVisible(undefined,[[0,0,0]],1));
assert(riteHullVisible([],[[0,0,0]],1));
assert(riteHullVisible([[1,0,0,0]],[[NaN,0,0]],1));
console.log('PASS',frames,'Domain geometry/camera samples, removed',removed,'of',original,'refs; retained',retained,'all original byte-identical triangles;',identical,'unchanged samples');
