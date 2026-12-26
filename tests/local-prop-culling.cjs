const assert=require('node:assert/strict');
const d=process.argv[2],{mat4,vec3}=require('gl-matrix');
const {staticBounds,localMeshVisible,clipFrustum}=require(d+'/static-visibility.js');
const {spirit,ring}=require(d+'/wind.js'),{sentryBody}=require(d+'/sentry-visual.js'),{keeperMesh,keeperMarker}=require(d+'/quest.js'),{coinMesh}=require(d+'/currency.js'),{sails,stationRotor}=require(d+'/scenery.js');
const meshes=[spirit(),ring(),sentryBody(),keeperMesh(),keeperMarker(false),coinMesh(),sails(),stationRotor()].map(m=>m.finish());
const cameras=[];for(const [x,y,z,lookX,lookY,lookZ] of [[0,5,12,0,2,0],[44,12,24,52,2,28],[-32,15,-26,-18,3,-14],[4,25,2,4,0,2],[0,2,12,1,1,13]]){
 const p=mat4.create(),v=mat4.create();mat4.perspective(p,1.08,844/390,.075,720);mat4.lookAt(v,[x,y,z],[lookX,lookY,lookZ],[.15,1,.04]);mat4.multiply(p,p,v);cameras.push(clipFrustum(p));
}
let omitted=0,accepted=0,vertices=0;
for(const mesh of meshes){const b=staticBounds(mesh);for(let i=0;i<35;i++){
 const m=mat4.create();mat4.translate(m,m,[Math.sin(i*2.311)*51,1.5+Math.cos(i*.91)*4,Math.cos(i*1.73)*51]);mat4.rotateY(m,m,i*.37);mat4.rotateX(m,m,i*.13);mat4.rotateZ(m,m,i*.21);mat4.scale(m,m,[i%3===0?-.75:1.75,.65+i%4*.25,1.1]);
 for(const rift of [0,.5,1])for(const clip of cameras){
  if(localMeshVisible(b,m,clip,rift)){accepted++;continue;}
  omitted++;
  const pad=.05+1.63*b.maxWind+.90*rift;
  // Every omitted mesh's actual transformed vertices, plus arbitrary
  // signed displacement inside the shader's safe envelope, must be
  // outside one shared homogeneous clip plane.
  assert(clip.some(([a,c,e,w])=>{
   const margin=pad*(Math.abs(a)+Math.abs(c)+Math.abs(e));
   for(let j=0;j<mesh.length;j+=7){const v=vec3.transformMat4(vec3.create(),[mesh[j],mesh[j+1],mesh[j+2]],m);vertices++;if(a*v[0]+c*v[1]+e*v[2]+w+margin>=0)return false;}
   return true;
  }),'an omitted actual mesh crosses all clip planes');
 }
}}
assert(omitted>1000&&accepted>100&&vertices>10000,{omitted,accepted,vertices});
const b=staticBounds(meshes[0]),m=mat4.create();mat4.translate(m,m,[1e4,0,0]);assert(localMeshVisible(b,m,[]),'invalid camera fails open');m[3]=.1;assert(localMeshVisible(b,m,cameras[0]),'nonaffine transform fails open');m[3]=0;m[1]=NaN;assert(localMeshVisible(b,m,cameras[0]),'nonfinite transform fails open');
console.log('PASS local prop culling: real transformed mesh vertices + shader margins, mixed scales/poses/clip cameras, invalid fallback',{omitted,accepted,vertices});
