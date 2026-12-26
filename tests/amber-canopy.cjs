const assert=require('node:assert/strict');
const dir=process.argv[2],{westValleyParts,village}=require(dir+'/scenery.js'),{westValleyTrees}=require(dir+'/island.js'),{archipelago}=require(dir+'/landscape.js'),{staticBounds,packStaticParts,indexStaticTriangles}=require(dir+'/static-visibility.js');
const p=westValleyParts(),v=village(),n=p.parts.length;
assert.equal(n,westValleyTrees.length);
for(const [i,t] of p.parts.entries()){
 const d=t.crown.finish(),meta=v.crowns[v.crowns.length-n+i];
 assert.equal(d.length/7,504);assert(d.every(Number.isFinite));for(let j=6;j<d.length;j+=7)assert.equal(d[j],-2);
 assert.deepEqual([meta.x,meta.z,meta.s,meta.y],[t.x,t.z,t.s,t.crownY]);assert.deepEqual(meta.mesh.finish(),d);
 // Each of four lobes is a closed connected 3-ring/2-pole surface.
 // Mesh vertices are duplicated for triangle shading, but geometric
 // edges must be shared exactly twice and all triangles have area.
 for(let k=0;k<4;k++){
  const m=d.subarray(k*126*7,(k+1)*126*7),edges=new Map();
  const key=i=>Array.from(m.subarray(i*7,i*7+3)).join(',');
  for(let j=0;j<m.length/7;j+=3){
   const A=m.subarray(j*7,j*7+3),B=m.subarray((j+1)*7,(j+1)*7+3),C=m.subarray((j+2)*7,(j+2)*7+3);
   const u=Array.from(A,(x,i)=>B[i]-x),w=Array.from(A,(x,i)=>C[i]-x);assert(Math.hypot(u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0])>1e-5);
   for(const [a,b] of [[j,j+1],[j+1,j+2],[j+2,j]]){const edge=[key(a),key(b)].sort().join(';');edges.set(edge,(edges.get(edge)??0)+1);}
  }
  assert([...edges.values()].every(x=>x===2));
 }
}
const indexed=indexStaticTriangles(packStaticParts(v.crowns.map(c=>c.mesh.finish())).data);assert(indexed,'portable indexed crown path remains active');
const spans=[],h=archipelago(spans).finish(),s=spans[12],b=staticBounds(h.subarray(s.first*7,(s.first+s.count)*7));
assert(b.max[0]<-94&&b.min[2]>8,'southern decorative ridge clears Amber Crest');
assert(Math.max(-81-b.max[0],0)>=10,'ten-metre sea buffer at dry crest');
if(process.argv[3]){
 const O=require(process.argv[3]+'/scenery.js'),L=require(process.argv[3]+'/landscape.js'),old=O.westValleyParts(),v0=O.village();
 assert.deepEqual(p.undergrowth.finish(),old.undergrowth.finish());
 assert.deepEqual(v.mesh.finish(),v0.mesh.finish(),'trunks and all scenery exact');
 for(let i=0;i<n;i++){
  const a=old.parts[i],q=p.parts[i];
  assert.deepEqual([a.x,a.y,a.z,a.s,a.crownY],[q.x,q.y,q.z,q.s,q.crownY]);
  assert.deepEqual(a.trunk.finish(),q.trunk.finish());assert.notDeepEqual(a.crown.finish(),q.crown.finish());
  const A=staticBounds(a.crown.finish()),B=staticBounds(q.crown.finish());
  for(let j=0;j<3;j++){assert(B.min[j]>=A.min[j]-.01&&B.max[j]<=A.max[j]+.01,'old crown envelope preserved');}
 }
 for(let i=0;i<v.crowns.length-n;i++)assert.deepEqual(v.crowns[i].mesh.finish(),v0.crowns[i].mesh.finish());
 const indexedOld=indexStaticTriangles(packStaticParts(v0.crowns.map(c=>c.mesh.finish())).data);assert.equal(indexed.data.byteLength+indexed.indices.byteLength,indexedOld.data.byteLength+indexedOld.indices.byteLength);
 const oldSpans=[],h0=L.archipelago(oldSpans).finish();assert.deepEqual(oldSpans,spans);
 for(const [i,r] of spans.entries()){
  const a=h0.subarray(r.first*7,(r.first+r.count)*7),c=h.subarray(r.first*7,(r.first+r.count)*7);
  if(i===12){for(let j=0;j<a.length;j+=7){assert(Math.abs(c[j]-a[j]+25)<2e-5&&Math.abs(c[j+1]-a[j+1])<2e-5&&Math.abs(c[j+2]-a[j+2]-2)<2e-5);assert.deepEqual(a.subarray(j+3,j+7),c.subarray(j+3,j+7));}}
  else assert.deepEqual(a,c);
 }
}
console.log('PASS 14 unchanged-budget closed golden canopies, original trunk/undergrowth/fade and indexed storage, exact other scenery, one translated horizon ridge');
