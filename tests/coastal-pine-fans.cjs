const assert=require('node:assert/strict');
const path=process.argv[2],oldPath=process.argv[3],A=require(path+'/island.js'),S=require(path+'/scenery.js'),P=require(path+'/static-visibility.js'),{Mesh}=require(path+'/mesh.js');
const grove=S.coastalPineParts(),old=oldPath?require(oldPath+'/scenery.js').coastalPineParts():null;
assert.equal(grove.parts.length,7);assert.equal(grove.parts.length,A.coastalPines.length);
let refs=0,packed=0;
for(let i=0;i<grove.parts.length;i++){
 const p=grove.parts[i],d=p.crown.finish();refs+=d.length/7;assert.equal(d.length/7,684);const index=P.indexStaticTriangles(d);assert(index);packed+=index.data.length/7;assert.equal(index.data.length/7,128);
 for(let j=0;j<d.length;j+=7){assert(d.subarray(j,j+7).every(Number.isFinite));assert.equal(d[j+6],0);assert(d[j+1]>p.y+1.9);}
 if(old){const a=old.parts[i];assert.deepEqual(a.trunk.finish(),p.trunk.finish());for(const k of ['x','y','z','s','crownY'])assert.equal(a[k],p[k]);
  assert.equal(a.crown.finish().length,d.length);assert.notDeepEqual(a.crown.finish(),d);
  const aBound=P.staticBounds(a.crown.finish()),bBound=P.staticBounds(d);for(let k=0;k<3;k++){
   assert(Math.abs(aBound.min[k]-bBound.min[k])<.20);assert(Math.abs(aBound.max[k]-bBound.max[k])<.20);
  }
  assert(bBound.min[1]>=aBound.min[1],'walking headroom maintained');
  assert.equal(P.indexStaticTriangles(a.crown.finish()).data.length,index.data.length);
 }
}
assert.equal(refs,4788);assert.equal(packed,896);
if(old){assert.deepEqual(grove.scrub.finish(),old.scrub.finish());const a=require(oldPath+'/scenery.js').village(),b=S.village();assert.deepEqual(a.mesh.finish(),b.mesh.finish());assert.deepEqual(a.trunks,b.trunks);
 for(let i=0;i<a.crowns.length;i++){const p=b.crowns[i];if(!A.coastalPines.some(q=>q.x===p.x&&q.z===p.z))assert.deepEqual(a.crowns[i].mesh.finish(),p.mesh.finish());}
}
// Check shared-ring manifold topology and genuine nondegenerate faces.
for(const r of [3,4])for(const phase of [.2,1.9,5.7,9.3]){
 const m=new Mesh();S.coastalNeedleFan(m,2,3,4,1.4,.48,.9,phase,0xacc17c,0x346d62,r);const d=m.finish(),p=P.indexStaticTriangles(d);
 assert.equal(p.data.length/7,(r-1)*6+2);assert.equal(d.length/7,36*(r-1));
 const edges=new Map();
 for(let j=0;j<p.indices.length;j+=3){const ids=[...p.indices.subarray(j,j+3)];assert.equal(new Set(ids).size,3);
  const pos=ids.map(i=>[...p.data.subarray(i*7,i*7+3)]),u=pos[1].map((x,k)=>x-pos[0][k]),v=pos[2].map((x,k)=>x-pos[0][k]);assert(Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])>1e-6);
  for(let k=0;k<3;k++){const a=[ids[k],ids[(k+1)%3]].sort((a,b)=>a-b).join(',');edges.set(a,(edges.get(a)??0)+1);}
 }
 assert([...edges.values()].every(v=>v===2));assert.equal(p.data.length/7-edges.size+p.indices.length/3,2);
}
console.log('PASS 7 windswept pines, 49 connected needle shelves, 4788 refs and 896 packed vertices exact, original trunks/scrub/fade metadata and walking headroom');
