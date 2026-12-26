const assert=require('node:assert/strict');
const dir=process.argv[2],S=require(dir+'/scenery.js'),V=require(dir+'/static-visibility.js');
const v=S.village(),data=v.mesh.finish(),total=data.length/7,trunkEnd=v.trunks.reduce((n,t)=>n+t.count,0),ranges=V.orderedStaticRanges(data,trunkEnd),pages=V.indexTownPages(data,ranges);
assert.equal(total,184500);assert.equal(V.indexStaticTriangles(data),null);assert(pages&&pages.length===2);assert(pages[0].count===pages[1].first&&pages[1].first+pages[1].count===total);assert(ranges.some(r=>r.first===pages[1].first));assert(trunkEnd<pages[0].count);
const words=new Uint32Array(data.buffer,data.byteOffset,data.length);let bytes=0,unique=0;
for(const p of pages){const packed=p.packed;assert(packed.indices instanceof Uint16Array&&packed.data.length/7<=65536);assert.equal(packed.indices.length,p.count);bytes+=packed.data.byteLength+packed.indices.byteLength;unique+=packed.data.length/7;
 const source=new Uint32Array(packed.data.buffer,packed.data.byteOffset,packed.data.length);
 for(let i=0;i<p.count;i++)for(let j=0;j<7;j++)assert.equal(source[packed.indices[i]*7+j],words[(p.first+i)*7+j],'all seven exact attribute bits and triangle order');
}
assert(bytes<data.byteLength*.56);
const refined=V.refineStaticRanges(data,ranges,96);
const cases=[...v.trunks,...ranges,...refined.flatMap(r=>[r.coarse,...r.children]),{first:0,count:total},{first:pages[1].first-3,count:6},{first:pages[1].first-96,count:291}];
// Every possible old draw span and some crossing spans must preserve the
// exact ordered reference sequence; no extra/reordered primitives.
for(const r of cases){let next=r.first,count=0;for(const p of pages){const local=V.staticPageRange(r,p);if(local){assert.equal(p.first+local.first,next);assert(local.count%3===0&&local.first%3===0&&local.first+local.count<=p.count);next+=local.count;count+=local.count;}}assert.equal(count,r.count);assert.equal(next,r.first+r.count);}
// All refined ranges and selected opaque ranges remain global. Tree
// fades never cross page seam. Fallback for nonbeneficial/small/grown.
for(const trunk of v.trunks)assert(V.staticPageRange(trunk,pages[0])&&V.staticPageRange(trunk,pages[1])===null);
assert.equal(V.indexTownPages(data.subarray(0,21),[]),null);
const oversized=new Float32Array(150000*7);for(let i=0;i<150000;i++)oversized[i*7]=i;
assert.equal(V.indexTownPages(oversized,V.orderedStaticRanges(oversized,0)),null);
console.log('PASS town 2 portable exact ordered Uint16 pages, seam '+pages[1].first+', '+total+' refs / '+unique+' unique; '+data.byteLength+' -> '+bytes+' bytes; '+cases.length+' old/crossing span checks and fallback');
