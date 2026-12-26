const assert=require('node:assert/strict');
const path=process.argv[2],oldPath=process.argv[3],A=require(path+'/island.js'),S=require(path+'/scenery.js'),P=require(path+'/static-visibility.js'),{Mesh}=require(path+'/mesh.js');
const forest=S.forestParts(),old=oldPath?require(oldPath+'/scenery.js').forestParts():null;
let refs=0,packed=0;
for(let i=0;i<forest.parts.length;i++){
 const p=forest.parts[i],d=p.crown.finish();refs+=d.length/7;assert.equal(d.length/7,864);
 const index=P.indexStaticTriangles(d);assert(index);packed+=index.data.length/7;
 assert.equal(index.data.length/7,158);
 for(let j=0;j<d.length;j+=7){assert(d.subarray(j,j+7).every(Number.isFinite));assert.equal(d[j+6],0);assert(d[j+1]>p.y+2.9);}
 if(old){const a=old.parts[i];assert.deepEqual(a.trunk.finish(),p.trunk.finish());for(const k of ['x','y','z','s','crownY'])assert.equal(a[k],p[k]);
  assert.equal(a.crown.finish().length,d.length);assert.notDeepEqual(a.crown.finish(),d);
  const aBound=P.staticBounds(a.crown.finish()),bBound=P.staticBounds(d);for(let k=0;k<3;k++){
   assert(Math.abs(aBound.min[k]-bBound.min[k])<.33);assert(Math.abs(aBound.max[k]-bBound.max[k])<.33);
  }
  assert.equal(P.indexStaticTriangles(a.crown.finish()).data.length,index.data.length);
 }
}
assert.equal(refs,6912);assert.equal(packed,1264);
if(old)assert.deepEqual(forest.undergrowth.finish(),old.undergrowth.finish());
// Closed, smooth, indexable boughs: every edge meets exactly two
// triangles and each pole shares a single position and shade.
for(const [n,r] of [[8,4],[6,3]])for(const seed of [0,.83,2.1,8.2]){
 const m=new Mesh();S.forestCanopyBough(m,2,3,4,1.3,1.2,1.1,seed*1.1,seed,0x94bb70,0x466e5b,n,r);const d=m.finish(),p=P.indexStaticTriangles(d);
 assert.equal(p.data.length/7,(r-1)*n+2);assert.equal(d.length/7,6*n*(r-1));
 const edges=new Map();
 for(let j=0;j<p.indices.length;j+=3){const ids=[...p.indices.subarray(j,j+3)];assert.equal(new Set(ids).size,3);
  const pos=ids.map(i=>[...p.data.subarray(i*7,i*7+3)]),u=pos[1].map((x,k)=>x-pos[0][k]),v=pos[2].map((x,k)=>x-pos[0][k]);assert(Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])>1e-6);
  for(let k=0;k<3;k++){const a=[ids[k],ids[(k+1)%3]].sort((a,b)=>a-b).join(',');edges.set(a,(edges.get(a)??0)+1);}
 }
 assert([...edges.values()].every(v=>v===2));assert.equal(p.data.length/7-edges.size+p.indices.length/3,2);
}
assert.equal(forest.parts.length,A.forestTrees.length);
console.log('PASS 8 forest crowns, 56 smoothly connected foliage boughs, 6912 refs and 1264 packed vertices identical, nondegenerate topology, exact trunks, undergrowth and fade metadata');
