const assert=require('node:assert/strict');
const dir=process.argv[2],I=require(dir+'/island.js'),{WIND_CACHE_LIFT}=require(dir+'/wind-cache.js'),{ribbon,windPlatforms}=require(dir+'/wind.js'),{meshOriginRadius,localSphereBounds,windCurrentBounds,staticBounds,staticVisible,clipFrustum}=require(dir+'/static-visibility.js'),{mat4,vec3}=require('gl-matrix');
const mesh=ribbon().finish(),r=meshOriginRadius(mesh);
assert(r>=1&&r<1.1);assert.equal(mesh.length/7,720);
const inBounds=(p,b)=>p.every((v,i)=>v>=b.min[i]-1e-5&&v<=b.max[i]+1e-5);
const fov=mat4.create(),view=mat4.create(),vp=mat4.create();
const frusta=[];
for(const [x,z,yaw] of [[3,10,0],[3,10,.88],[39,25,1.57],[56,-22,1.57],[-28,-10,0],[-35,31,0]]){
 mat4.perspective(fov,1,16/9,.075,720);mat4.lookAt(view,[x-Math.sin(yaw)*8,6,z+Math.cos(yaw)*8],[x+Math.sin(yaw)*8,8,z-Math.cos(yaw)*8],[0,1,0]);mat4.multiply(vp,fov,view);frusta.push(clipFrustum(vp));
}
const p=vec3.create(),q=mat4.create();let invisible=0,visible=0,samples=0;
for(const c of [...I.currents,I.stationLift,WIND_CACHE_LIFT]){
 const column=windCurrentBounds(c,r*2.3);
 for(let t=0;t<42;t+=.91)for(let j=0;j<20;j++){
  const age=(t*.35+j/20)%1,a=j*2.399+t*1.2,rad=c.r*(.70+.17*Math.sin(j*3)),X=c.x+Math.sin(a)*rad,Y=c.base+age*(c.top-c.base),Z=c.z+Math.cos(a)*rad;
  const length=1.3+age,box=localSphereBounds(X,Y,Z,r*Math.max(1.15,length));
  const tests=frusta.map(clip=>staticVisible(column,clip)&&staticVisible(box,clip));
  mat4.identity(q);mat4.translate(q,q,[X,Y,Z]);mat4.rotateY(q,q,a+Math.PI/2);mat4.rotateX(q,q,-.9);mat4.scale(q,q,[1.15,1.15,length]);
  for(let i=0;i<mesh.length;i+=7){
   vec3.transformMat4(p,[mesh[i],mesh[i+1],mesh[i+2]],q);
   assert(inBounds(p,box)&&inBounds(p,column),'actual rotated ribbon lies in both envelopes');
   samples++;
  }
  for(const [k,yes] of tests.entries()){
   if(yes){visible++;continue;}invisible++;
   const clip=frusta[k];assert(clip.some(([a,b,c,d])=>{
    for(let i=0;i<mesh.length;i+=7){vec3.transformMat4(p,[mesh[i],mesh[i+1],mesh[i+2]],q);if(a*p[0]+b*p[1]+c*p[2]+d>=0)return false;}
    return true;
   }), 'skipped ribbon fully outside a clip plane');
  }
 }
}
assert(invisible>0&&visible>0);
const platforms=windPlatforms().finish(),b=staticBounds(platforms);for(let i=0;i<platforms.length;i+=7)assert(inBounds([platforms[i],platforms[i+1],platforms[i+2]],b));
assert(staticVisible(windCurrentBounds(I.currents[0],r*2.3),[]),'unknown camera fails open');
console.log('PASS actual ribbon mesh swept current / per-particle envelopes, every culled sample outside a clip plane, platforms complete bounds', {samples,invisible,visible});
