const assert=require('node:assert/strict');
const {Buffer}=require('node:buffer');
const path=process.argv[2],previous=process.argv[3],A=require(path+'/island.js'),S=require(path+'/scenery.js'),V=require(path+'/static-visibility.js');
const count=data=>data.length/7;
const rgb=(a,i)=>[...a.subarray(i+3,i+6)].map(v=>Math.round(v*255));
const same=(a,b)=>a.length===b.length&&Buffer.from(a.buffer,a.byteOffset,a.byteLength).equals(Buffer.from(b.buffer,b.byteOffset,b.byteLength));
let changedGlass=0,roofRefs=0,chimneyRefs=0,minFoot=Infinity,minCap=Infinity,styles=new Set(),areas=[];
for(const [x,z,s=0] of [...A.houses,...A.mills]){
 const size=A.cottageSize(x,z,s),m=S.cottageMesh(x,z,s).finish(),h=size.y+size.h,R=size.r+.49;
 const roofStart=count(m)-324,roof=m.subarray(roofStart*7,(roofStart+216)*7);
 const wallEnd=roofStart-72-(s?0:30);
 if(previous){
   const old=require(previous+'/scenery.js').cottageMesh(x,z,s).finish();
   assert.equal(m.length,old.length);
   for(let i=0;i<wallEnd*7;i+=7){
    for(const k of [0,1,2,6])assert.equal(m[i+k],old[i+k],'opaque wall coverage unchanged');
    if(rgb(m,i).some((c,j)=>c!==rgb(old,i)[j])){
      const [r,g,b]=rgb(old,i);assert(b>r+15&&g>r+10,'only window glazing RGB changed');changedGlass++;
    }
   }
   assert(same(m.subarray((roofStart-72)*7,roofStart*7),old.subarray((roofStart-72)*7,roofStart*7)),'original eaves exact');
   assert(same(m.subarray((roofStart+216)*7),old.subarray((roofStart+216)*7)),'finial unchanged');
   if(s)assert(same(roof,old.subarray(roofStart*7,(roofStart+216)*7)),'mill roof exact');
 }
 const heights=[0,size.roof*.29/2.35,size.roof*1.10/2.35,size.roof],rad=[[],[],[],[]];
 for(let i=0;i<roof.length;i+=7){
  const k=heights.findIndex(y=>Math.abs(roof[i+1]-h-y)<1e-5);assert(k>=0);
  rad[k].push(Math.hypot(roof[i]-x,roof[i+2]-z));assert(rad[k].at(-1)<=R+1e-5);
 }
 const mean=q=>q.reduce((n,x)=>n+x,0)/q.length,sh=s?[.83,.43]:size.style===0?[.85,.405]:size.style===1?[.895,.505]:[.755,.365];
 assert(Math.abs(mean(rad[1])-R*sh[0])<1e-5);assert(Math.abs(mean(rad[2])-(R*sh[1]+.035))<1e-5);
 assert.equal(V.indexStaticTriangles(roof).data.length/7,48);
 if(s)continue;
 styles.add(sh.join(','));roofRefs+=count(roof);
 const chimney=m.subarray(wallEnd*7,(wallEnd+30)*7);chimneyRefs+=count(chimney);
 const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
 for(let i=0;i<chimney.length;i+=7)for(let k=0;k<3;k++){min[k]=Math.min(min[k],chimney[i+k]);max[k]=Math.max(max[k],chimney[i+k]);}
 assert(max[1]<h+size.roof+.37,'chimney bounded by existing roof finial');
 const surface=(x,z)=>{
  let high=-Infinity;
  for(let i=0;i<roof.length;i+=21){
   const a=[roof[i],roof[i+1],roof[i+2]],b=[roof[i+7],roof[i+8],roof[i+9]],c=[roof[i+14],roof[i+15],roof[i+16]];
   const ux=b[0]-a[0],uz=b[2]-a[2],vx=c[0]-a[0],vz=c[2]-a[2],dx=x-a[0],dz=z-a[2],det=ux*vz-uz*vx;
   if(Math.abs(det)<1e-9)continue;
   const u=(dx*vz-dz*vx)/det,v=(ux*dz-uz*dx)/det;
   if(u>=-1e-6&&v>=-1e-6&&u+v<=1+1e-6)high=Math.max(high,a[1]+u*(b[1]-a[1])+v*(c[1]-a[1]));
  }
  return high;
 };
 // Independent fine sampling of submitted roof triangles, including
 // the corners and all edges, rather than checking a nominal cone.
 for(let j=0;j<=16;j++)for(let k=0;k<=16;k++){
  const X=min[0]+(max[0]-min[0])*j/16,Z=min[2]+(max[2]-min[2])*k/16,Y=surface(X,Z);
  assert(Number.isFinite(Y));const buried=Y-min[1],cap=max[1]-Y;
  minFoot=Math.min(minFoot,buried);minCap=Math.min(minCap,cap);
  assert(buried>.10&&cap>.48,[x,z,Y,buried,cap]);
 }
 areas.push(3*size.w*size.w);
}
assert(styles.size===3&&roofRefs===8*216&&chimneyRefs===8*30&&Math.min(...areas)>31);
if(previous){
 const old=require(previous+'/scenery.js'),O=require(previous+'/island.js');
 assert.deepEqual(A.houses,O.houses);assert.deepEqual(A.mills,O.mills);assert.deepEqual(A.obstacles,O.obstacles);
 assert(same(S.terrain().finish(),old.terrain().finish()),'terrain exact');
 assert(same(S.hubInnMesh().finish(),old.hubInnMesh().finish()),'inn exact');
 assert(same(S.travelHamletScenery().finish(),old.travelHamletScenery().finish()),'coastal hamlet exact');
 const a=old.village(),b=S.village();assert.deepEqual(a.trunks,b.trunks);assert.equal(count(a.mesh.finish()),count(b.mesh.finish()));assert.equal(a.crowns.length,b.crowns.length);
 for(let i=0;i<a.crowns.length;i++)assert(same(a.crowns[i].mesh.finish(),b.crowns[i].mesh.finish()));
 let oldPacking=V.indexTownPages(a.mesh.finish(),V.orderedStaticRanges(a.mesh.finish(),a.trunks.reduce((n,t)=>n+t.count,0)));
 let newPacking=V.indexTownPages(b.mesh.finish(),V.orderedStaticRanges(b.mesh.finish(),b.trunks.reduce((n,t)=>n+t.count,0)));
 assert(oldPacking&&newPacking);
 const size=p=>p.reduce((n,r)=>n+r.packed.data.byteLength+r.packed.indices.byteLength,0);
 assert.equal(size(oldPacking),size(newPacking),'exact indexed static storage budget');
 assert(changedGlass>500);
 console.log('Exact original terrain, obstacles, inn, hamlet, crowns, cottage face positions, mill roofs and '+size(newPacking)+' bytes packed town storage; '+changedGlass+' glazing refs RGB changed.');
}
console.log('PASS 8 homes / 3 roof profiles, '+roofRefs+' roof refs and '+chimneyRefs+' chimney refs retained, all 2312 actual chimney footprint samples grounded and visible: minimum buried '+minFoot.toFixed(3)+'m, cap clearance '+minCap.toFixed(3)+'m; areas '+Math.min(...areas).toFixed(2)+'–'+Math.max(...areas).toFixed(2)+'m².');
