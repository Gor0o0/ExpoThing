const assert=require('node:assert/strict');
const {Buffer}=require('node:buffer');
const dir=process.argv[2],S=require(dir+'/scenery.js'),A=require(dir+'/island.js'),P=require(dir+'/static-visibility.js');
const n=S.village(),old=process.argv[3]?require(process.argv[3]+'/scenery.js').village():null;
const eq=(a,b)=>a.length===b.length&&Buffer.from(a.buffer,a.byteOffset,a.byteLength).equals(Buffer.from(b.buffer,b.byteOffset,b.byteLength));
assert.equal(A.trees.length,27);assert.equal(n.crowns.length,59);assert.equal(n.mesh.finish().length/7,184500);
const sub=(a,b)=>a.map((v,k)=>v-b[k]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a.reduce((r,v,k)=>r+v*b[k],0),ray=[.921,.337,.19];
const point=(d,i)=>Array.from(d.subarray(i,i+3));
function inside(d,p){
 let hits=0;
 for(let i=0;i<d.length;i+=21){
  const a=point(d,i),b=point(d,i+7),c=point(d,i+14),u=sub(b,a),v=sub(c,a),h=cross(ray,v),det=dot(u,h);
  if(Math.abs(det)<1e-9)continue;
  const q=sub(p,a),s=dot(q,h)/det;if(s<0||s>1)continue;
  const r=cross(q,u),t=dot(ray,r)/det;if(t<0||s+t>1)continue;
  if(dot(v,r)/det>1e-7)hits++;
 }
 return hits%2===1;
}
function closed(d,expectedVertices){
 const nodes=new Set(),edges=new Map();
 for(let i=0;i<d.length;i+=21){
  const points=[point(d,i),point(d,i+7),point(d,i+14)];
  assert(Math.hypot(...cross(sub(points[1],points[0]),sub(points[2],points[0])))>1e-9,'nondegenerate leaf faces');
  const keys=points.map(p=>p.join(','));
  for(const key of keys)nodes.add(key);
  for(let k=0;k<3;k++){
   const a=keys[k],b=keys[(k+1)%3];assert(a!==b);
   const id=a<b?a+'|'+b:b+'|'+a,prior=edges.get(id)??[0,0];prior[0]++;
   prior[1]+=a<b?1:-1;edges.set(id,prior);
  }
  for(const k of [i,i+7,i+14]){assert(d.subarray(k,k+7).every(Number.isFinite));for(let v=3;v<6;v++)assert(d[k+v]>=0&&d[k+v]<=1);assert.equal(d[k+6],0);}
 }
 assert.equal(nodes.size,expectedVertices);
 assert.equal(nodes.size-edges.size+d.length/21,2,'each connected shell is closed genus 0');
 for(const [count,direction] of edges.values()){assert.equal(count,2);assert.equal(direction,0);}
}
let seed=672,random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
let refs=0,mainCount=0,buds=0,nearContacts=0,branches=0,maxExtension=0,minSpan=Infinity;
for(const [i,[x,z,s]] of A.trees.entries()){
 const c=n.crowns[i],d=c.mesh.finish(),Y=A.height(x,z);
 assert.deepEqual([c.x,c.z,c.s],[x,z,s]);assert.equal(c.y,Y+5.1*s);
 assert.equal(d.length/7,4224);
 assert.deepEqual(A.obstacles[i],[x,z,.35*s]);refs+=d.length/7;
 if(old){
  const before=old.crowns[i],o=before.mesh.finish(),a=P.staticBounds(o),b=P.staticBounds(d);
  assert.deepEqual([c.x,c.y,c.z,c.s],[before.x,before.y,before.z,before.s]);assert.equal(o.length/7,7722);
  for(let k=0;k<3;k++){
   const ratio=(b.max[k]-b.min[k])/(a.max[k]-a.min[k]);minSpan=Math.min(minSpan,ratio);
   assert(ratio>.93&&ratio<1.03,'no collapsed or swollen crown silhouette');
   const ext=Math.max(a.min[k]-b.min[k],b.max[k]-a.max[k])/s;maxExtension=Math.max(maxExtension,ext);assert(ext<=.10,'keep prior conservative canopy envelope within 0.1 scale unit');
  }
 }
 for(let j=0;j<11;j++){
  const a=j*2.4,r=j===0?0:1.75*s*random()**.34,X=x+r*Math.sin(a),Z=z+r*Math.cos(a),y=Y+(5.8-r/s+random()*.92)*s;
  random();for(let k=0;k<4;k++){random();random();} // exact original PRNG draws
  const base=j*384*7,main=d.subarray(base,base+240*7);
  closed(main,42);mainCount++;
  assert(inside(main,[X,y,Z]),'original branch anchor is enclosed by same rooted canopy centre');if(j<6)branches++;
  let light=0;const palette=new Set();
  for(let k=0;k<main.length;k+=7){
   palette.add(Array.from(main.subarray(k+3,k+6)).join(','));
   if(i%4===0?main[k+3]>main[k+4]&&main[k+5]>main[k+4]:main[k+4]>main[k+3]&&main[k+4]>main[k+5])light++;
  }
  assert(palette.size>15&&light>180,'baked shaded foliage palette, not flat spheres');
  for(let k=0;k<2;k++){
   const bud=d.subarray(base+(240+k*72)*7,base+(240+(k+1)*72)*7);
   closed(bud,14);buds++;
   // At least one real bud vertex overlaps its own or adjoining large
   // branch shell. No tiny detached leaves floating beside the tree.
   const meets=(other)=>{for(let p=0;p<bud.length;p+=7)if(inside(other,point(bud,p)))return true;return false;};
   if(meets(main))nearContacts++;
   else assert(Array.from({length:11},(_,a)=>a).filter(a=>a!==j).some(q=>meets(d.subarray(q*384*7,q*384*7+240*7))),'bud is connected to its adjacent canopy');
  }
 }
}
assert.equal(refs,114048);assert.equal(mainCount,297);assert.equal(buds,594);assert.equal(branches,162);
const data=P.packStaticParts(n.crowns.map(g=>g.mesh.finish())).data,pack=P.indexStaticTriangles(data);
assert.equal(data.length/7,134820);assert.equal(pack.data.length/7,24604);assert.equal(pack.data.byteLength+pack.indices.byteLength,958552);
if(old){
 assert(eq(n.mesh.finish(),old.mesh.finish()),'all trunks, cottages, ruins, meadow props, RNG pebbles, world decor byte-exact');
 assert.deepEqual(n.trunks,old.trunks);
 for(let i=27;i<n.crowns.length;i++){assert(eq(n.crowns[i].mesh.finish(),old.crowns[i].mesh.finish()),'other forest and regional crowns exact');}
 const prior=P.packStaticParts(old.crowns.map(g=>g.mesh.finish())).data,op=P.indexStaticTriangles(prior);
 assert.equal(prior.length/7,229266);assert.equal(op.data.length/7,41533);assert.equal(op.data.byteLength+op.indices.byteLength,1621456);
 console.log('Exact 232 comparison: all non-meadow crown geometry untouched; min span ratio '+minSpan.toFixed(3)+', max envelope extension '+maxExtension.toFixed(3)+' scale; −94,446 crown refs, −662,904 packed bytes');
}
console.log('PASS '+mainCount+' closed connected leaf masses, '+buds+' attached subordinate lobes, '+branches+' original covered branch tips, '+nearContacts+' own-shell contacts, '+refs+' main tree refs / '+pack.data.length/7+' packed complete crown vertices');
