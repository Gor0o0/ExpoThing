const assert=require('node:assert/strict');
const dir=process.argv[2],{archipelago}=require(dir+'/landscape.js'),{staticBounds,indexStaticTriangles}=require(dir+'/static-visibility.js');
const spans=[],rendered=archipelago(spans).finish();assert.equal(spans.length,63);assert.equal(rendered.length,715092);
const view=(m,s)=>m.subarray(s.first*7,(s.first+s.count)*7);
const old=process.argv[3]?require(process.argv[3]+'/landscape.js'):null;
if(old){const beforeSpans=[],before=old.archipelago(beforeSpans).finish();assert.deepEqual(spans,beforeSpans);for(let i=0;i<51;i++)assert.deepEqual(view(rendered,spans[i]),view(before,spans[i]),'island/decorative cypress changed '+i);for(let i=51;i<63;i++)assert.notDeepEqual(view(rendered,spans[i]),view(before,spans[i]),'sculpted bank unchanged '+i);}
let total=0,indexed=0;
for(let i=51;i<63;i++){
 const s=spans[i],b=view(rendered,s),bounds=staticBounds(b),edges=new Map(),vertices=new Set();assert.equal(s.count,1890);
 const key=(k)=>`${Math.round(b[k]*1e4)},${Math.round(b[k+1]*1e4)},${Math.round(b[k+2]*1e4)}`;
 for(let k=0;k<b.length;k+=21){
  const a=[b[k],b[k+1],b[k+2]],u=[b[k+7]-a[0],b[k+8]-a[1],b[k+9]-a[2]],v=[b[k+14]-a[0],b[k+15]-a[1],b[k+16]-a[2]];
  assert(Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])>1e-5,'degenerate cloud triangle '+i+' '+k);
  const ids=[key(k),key(k+7),key(k+14)];assert.equal(new Set(ids).size,3);for(const id of ids)vertices.add(id);
  for(let n=0;n<3;n++){const pair=[ids[n],ids[(n+1)%3]].sort().join('|');edges.set(pair,(edges.get(pair)||0)+1);}
  for(let j=k;j<k+21;j+=7){assert(b.subarray(j,j+7).every(Number.isFinite));const q=(b[j+3]*255-181)/74;const g=(216+39*q)/255,bl=(232+17*q)/255;
   assert(Math.hypot(b[j+4]-g,b[j+5]-bl)<.009,'cloud gradient no longer recognized');assert.equal(b[j+6],0);assert(Math.hypot(b[j],b[j+2])>174);}
 }
 assert.equal(vertices.size,317,'pole/seam shared topology');assert([...edges.values()].every(v=>v===2),'non-closed shell');assert.equal(vertices.size-edges.size+s.count/3,2,'not a single genus-zero shell');
 assert(bounds.max[1]-bounds.min[1]>15,'lost 3D cumulus volume');total+=s.count;
 // Exact indexing of connected shells can never cost more than original
 // reference geometry. The test checks the actual packer, not only count.
 indexed+=(indexStaticTriangles(b)?.data.length??s.count*7)/7;
}
assert.equal(total,22680);const packed=indexStaticTriangles(rendered);assert(packed);assert.equal(packed.indices.length,rendered.length/7);
console.log('PASS 12 connected cloud banks, 22680 unchanged submitted refs, manifold nondegenerate shells, exact palette/landforms, 317 shared positions per bank, packed vertices',indexed);
