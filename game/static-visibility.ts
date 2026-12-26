// Conservative clip-space visibility for static world geometry. Use the
// actual final camera matrix (including cinematics/roll) and mesh vertices;
// never infer visibility from player heading, camera target or tile center.
export type StaticBounds={min:[number,number,number];max:[number,number,number];maxWind:number;count:number};
export type StaticRange={first:number;count:number;bounds:StaticBounds};
export type ClipFrustum=readonly (readonly [number,number,number,number])[];
function emptyBounds():StaticBounds{return {min:[Infinity,Infinity,Infinity],max:[-Infinity,-Infinity,-Infinity],maxWind:0,count:0};}
function include(b:StaticBounds,data:Float32Array,i:number){
  for(let j=0;j<3;j++){b.min[j]=Math.min(b.min[j],data[i+j]);b.max[j]=Math.max(b.max[j],data[i+j]);}
  b.maxWind=Math.max(b.maxWind,data[i+6]);b.count++;
}
export function staticBounds(data:Float32Array):StaticBounds{
  const b=emptyBounds();for(let i=0;i<data.length;i+=7)include(b,data,i);return b;
}
// A mode-6 world ribbon is rotated and then non-uniformly scaled.
// Its original mesh-derived radius times the maximum scale encloses
// every orientation throughout the wind column's full animation.
export function meshOriginRadius(data:Float32Array){
  let r=0;
  for(let i=0;i<data.length;i+=7)r=Math.max(r,Math.hypot(data[i],data[i+1],data[i+2]));
  return r;
}
export function localSphereBounds(x:number,y:number,z:number,r:number):StaticBounds{
  return {min:[x-r,y-r,z-r],max:[x+r,y+r,z+r],maxWind:0,count:1};
}
export function windCurrentBounds(c:{x:number;z:number;r:number;base:number;top:number},sweptRadius:number):StaticBounds{
  const radial=.87*Math.abs(c.r)+sweptRadius;
  return {min:[c.x-radial,Math.min(c.base,c.top)-sweptRadius,c.z-radial],
    max:[c.x+radial,Math.max(c.base,c.top)+sweptRadius,c.z+radial],maxWind:0,count:1};
}
export function clipFrustum(matrix:ArrayLike<number>):ClipFrustum{
  // Fail open for an invalid camera during initialization or transitions.
  if(matrix.length<16||Array.from(matrix).some(n=>!Number.isFinite(n)))return [];
  const out:[number,number,number,number][]=[];
  for(let a=0;a<3;a++)for(const s of [-1,1])out.push([
    matrix[3]+s*matrix[a],matrix[7]+s*matrix[4+a],matrix[11]+s*matrix[8+a],matrix[15]+s*matrix[12+a],
  ]);
  return out;
}
export function staticVisible(b:StaticBounds,clip:ClipFrustum,riftOpen=0){
  if(!b.count)return false;
  // Vertex shader wind: x <= 1.62*wind, z <= .44*wind. Rift:
  // |seed| <= 1.49, displacement in xz <= .579*open and
  // y in [-.68,.714]*open. Expand all axes safely by the same margin.
  // .05 includes floating-point clip tests; no depth/occlusion inference.
  const pad=.05+1.63*b.maxWind+.90*Math.max(0,riftOpen);
  const a=b.min[0],c=b.min[1],e=b.min[2],f=b.max[0],g=b.max[1],h=b.max[2];
  if(!Number.isFinite(pad)||!Number.isFinite(a)||!Number.isFinite(c)||!Number.isFinite(e)||!Number.isFinite(f)||!Number.isFinite(g)||!Number.isFinite(h))return true;
  // The six expanded coordinates are invariant across all planes.
  // Computing them once uses the identical ordered floating operations,
  // but avoids repeated additions and Array.some callbacks per plane.
  const A=a-pad,C=c-pad,E=e-pad,F=f+pad,G=g+pad,H=h+pad;
  for(let i=0;i<clip.length;i++){
    const p=clip[i],x=p[0],y=p[1],z=p[2],w=p[3];
    // If even the support point lies outside one homogeneous clip
    // plane, the complete padded box is outside. A box intersecting the
    // near plane or frustum is always drawn in full.
    const d=w+x*(x>=0?F:A)+y*(y>=0?G:C)+z*(z>=0?H:E);
    if(d<0)return false;
  }
  return true;
}
// Test a local-object bound against the *actual* affine model used by the
// renderer. Transform each clip-plane normal to local space instead of
// expanding a world-space box around every rotated/scaled mesh. Preserve
// the shader's world-space wind/rift displacement margin and fail open
// if a caller supplies a non-affine or invalid model.
export function localMeshVisible(b:StaticBounds,m:ArrayLike<number>,clip:ClipFrustum,riftOpen=0){
  if(!b.count)return false;
  if(m.length<16||m[3]!==0||m[7]!==0||m[11]!==0||m[15]!==1)return true;
  for(let i=0;i<16;i++)if(!Number.isFinite(m[i]))return true;
  const pad=.05+1.63*b.maxWind+.90*Math.max(0,riftOpen);
  if(!Number.isFinite(pad)||b.min.some(v=>!Number.isFinite(v))||b.max.some(v=>!Number.isFinite(v)))return true;
  for(const [x,y,z,w] of clip){
    const a=x*m[0]+y*m[1]+z*m[2],c=x*m[4]+y*m[5]+z*m[6],e=x*m[8]+y*m[9]+z*m[10];
    const d=w+x*m[12]+y*m[13]+z*m[14]+a*(a>=0?b.max[0]:b.min[0])+c*(c>=0?b.max[1]:b.min[1])+e*(e>=0?b.max[2]:b.min[2])+pad*(Math.abs(x)+Math.abs(y)+Math.abs(z));
    if(d<0)return false;
  }
  return true;
}
// The same conservative support test, with a mask of the only planes
// that still intersect the parent. Every enclosed child has no larger
// wind/rift expansion, so planes that fully contain the padded parent
// cannot reject it. Preserve the exact old arithmetic and plane order.
export function staticClipMask(b:StaticBounds,clip:ClipFrustum,riftOpen=0){
  if(!b.count)return -1;
  const pad=.05+1.63*b.maxWind+.90*Math.max(0,riftOpen);
  const all=clip.length>30?-2:(1<<clip.length)-1;
  const a=b.min[0],c=b.min[1],e=b.min[2],f=b.max[0],g=b.max[1],h=b.max[2];
  if(!Number.isFinite(pad)||!Number.isFinite(a)||!Number.isFinite(c)||!Number.isFinite(e)||!Number.isFinite(f)||!Number.isFinite(g)||!Number.isFinite(h))return all;
  const A=a-pad,C=c-pad,E=e-pad,F=f+pad,G=g+pad,H=h+pad;
  let mask=0;
  for(let i=0;i<clip.length;i++){
    const p=clip[i],x=p[0],y=p[1],z=p[2],w=p[3];
    const hi=w+x*(x>=0?F:A)+y*(y>=0?G:C)+z*(z>=0?H:E);
    if(hi<0)return -1;
    const lo=w+x*(x>=0?A:F)+y*(y>=0?C:G)+z*(z>=0?E:H);
    if(lo<0)mask=all===-2?-2:mask|(1<<i);
  }
  return mask;
}
// The filtered plane list is shared by all children with the same
// mask during this frame; each child executes the original hot loop.
export function staticMaskPlanes(clip:ClipFrustum,mask:number):ClipFrustum{
  if(mask===-2)return clip;
  return clip.filter((_,i)=>(mask&(1<<i))!==0);
}
export type StaticRefinement={coarse:StaticRange;children:StaticRange[]};
// Subdivide existing ordered spans in place. Triangle, vertex and element
// offsets are untouched, including equal-depth seams and material order.
export function refineStaticRanges(data:Float32Array,ranges:readonly StaticRange[],block=192):StaticRefinement[]{
  const step=Math.max(3,Math.floor(block/3)*3);
  return ranges.map(coarse=>{
    const children:StaticRange[]=[];
    for(let first=coarse.first;first<coarse.first+coarse.count;first+=step){
      const count=Math.min(step,coarse.first+coarse.count-first);
      children.push({first,count,bounds:staticBounds(data.subarray(first*7,(first+count)*7))});
    }
    return {coarse,children};
  });
}
// Close the smallest gaps just as visibleStaticRanges does. Keep the
// largest k-1 separators with a bounded insertion list instead of the
// quadratic repeated merges when the refined boundary has many runs.
// A tie retains the later separator, matching the old first-smallest merge.
function capStaticRuns(runs:{first:number;count:number}[],budget:number){
  const k=Math.max(1,Math.floor(budget));
  if(runs.length<=k)return runs;
  const keep:{gap:number;at:number}[]=[];
  for(let i=0;i<runs.length-1;i++){
    const gap=runs[i+1].first-runs[i].first-runs[i].count;
    let at=0;while(at<keep.length&&keep[at].gap>gap)at++;
    if(at>=k-1)continue;
    keep.splice(at,0,{gap,at:i});if(keep.length>k-1)keep.pop();
  }
  const separators=new Set(keep.map(x=>x.at)),out:{first:number;count:number}[]=[];
  let first=runs[0].first;
  for(let i=0;i<runs.length;i++)if(i===runs.length-1||separators.has(i)){
    out.push({first,count:runs[i].first+runs[i].count-first});
    if(i+1<runs.length)first=runs[i+1].first;
  }
  return out;
}
export function visibleRefinedStaticRanges(refinements:readonly StaticRefinement[],clip:ClipFrustum,riftOpen=0,maxDraws=4){
  const coarse:{first:number;count:number}[]=[],fine:{first:number;count:number}[]=[];
  const masked:ClipFrustum[]=[];
  for(const {coarse:r,children} of refinements){
    const mask=staticClipMask(r.bounds,clip,riftOpen);
    if(mask===-1)continue;
    appendStaticRange(coarse,r);
    if(mask===0)appendStaticRange(fine,r);
    else {
      const planes=mask===-2?clip:masked[mask]??(masked[mask]=staticMaskPlanes(clip,mask));
      for(const child of children)if(staticVisible(child.bounds,planes,riftOpen))appendStaticRange(fine,child);
    }
  }
  if(!coarse.length)return coarse;
  const baseline=capStaticRuns(coarse,maxDraws),refined=capStaticRuns(fine,baseline.length);
  const refs=(ranges:readonly {count:number}[])=>ranges.reduce((n,r)=>n+r.count,0);
  // Refined visibility may lead to differently merged gaps. Never trade
  // fewer clipped triangles for more actual draws or submitted references.
  return refs(refined)<refs(baseline)?refined:baseline;
}
// Partition complete triangles, retaining all original float attributes
// and per-chunk source order. One static upload; contiguous visible chunks
// are merged into ranges, not individual buffers or a per-frame mesh.
export function partitionStaticTriangles(data:Float32Array,tileSize=16){
  const groups=new Map<string,{x:number;z:number;offsets:number[];bounds:StaticBounds}>();
  for(let i=0;i<data.length;i+=21){
    const x=Math.floor((data[i]+data[i+7]+data[i+14])/(3*tileSize));
    const z=Math.floor((data[i+2]+data[i+9]+data[i+16])/(3*tileSize));
    const id=x+','+z;
    let g=groups.get(id);
    if(!g){g={x,z,offsets:[],bounds:emptyBounds()};groups.set(id,g);}
    g.offsets.push(i);for(let j=0;j<21;j+=7)include(g.bounds,data,i+j);
  }
  const packed=new Float32Array(data.length),ranges:StaticRange[]=[];
  let at=0;
  for(const g of [...groups.values()].sort((a,b)=>a.z-b.z||a.x-b.x)){
    const first=at/7;
    for(const i of g.offsets){packed.set(data.subarray(i,i+21),at);at+=21;}
    ranges.push({first,count:at/7-first,bounds:g.bounds});
  }
  return {data:packed,ranges};
}
// Intern the *bits* of all seven attributes, not just position. Indices
// follow the original triangle order one for one, so existing visibility
// spans and per-part fade offsets keep their exact element counts/order.
// UNSIGNED_SHORT is core WebGL/Expo GL; very large future layers fall
// back to their original unindexed submission rather than wrap indices.
export function indexStaticTriangles(data:Float32Array){
  const words=new Uint32Array(data.buffer,data.byteOffset,data.length),limit=Math.min(data.length/7,65536);
  // A bounded typed hash table avoids several hundred thousand temporary
  // string keys during Android scene startup. Every collision is checked
  // against all seven original uint32 attribute words before sharing.
  let slots=1;while(slots<2*limit)slots*=2;
  const table=new Uint32Array(slots),mask=slots-1,packed=new Float32Array(limit*7);
  const interned=new Uint32Array(packed.buffer),indices=new Uint16Array(data.length/7);
  let count=0;
  for(let i=0;i<words.length;i+=7){
    let hash=2166136261;
    for(let j=0;j<7;j++)hash=Math.imul(hash^words[i+j],16777619);
    // Float32 words often share low bits; fold upper bits into the slot.
    hash^=hash>>>16;
    let slot=hash&mask,index=-1;
    while(table[slot]){
      const candidate=table[slot]-1,at=candidate*7;
      let j=0;while(j<7&&interned[at+j]===words[i+j])j++;
      if(j===7){index=candidate;break;}
      slot=(slot+1)&mask;
    }
    if(index<0){
      if(count===65536)return null;
      index=count++;table[slot]=index+1;
      interned.set(words.subarray(i,i+7),index*7);
    }
    indices[i/7]=index;
  }
  if(count*28+indices.byteLength>=data.byteLength)return null;
  return {data:packed.slice(0,count*7),indices};
}
// Consecutive blocks preserve the original draw order when opaque meshes
// contain equal-depth surfaces. This only records bounds, no vertex copy.
export function orderedStaticRanges(data:Float32Array,first=0){
  const block=768,ranges:StaticRange[]=[];
  for(let offset=first;offset<data.length/7;offset+=block){
    const count=Math.min(block,data.length/7-offset);
    ranges.push({first:offset,count,bounds:staticBounds(data.subarray(offset*7,(offset+count)*7))});
  }
  return ranges;
}
// Town geometry contains fading trunks and ordered opaque spans. Keep
// all seven attribute bits and global reference order, but use two
// independently portable Uint16 pages when the whole layer exceeds
// 65,536 distinct vertices. The seam is an existing opaque block edge.
// A grown mesh that no longer packs into two pages falls back unchanged.
export function indexTownPages(data:Float32Array,ranges:readonly StaticRange[]){
  const count=data.length/7;
  if(count<=65536||!ranges.length)return null;
  let seam=0,best=Infinity;
  for(const r of ranges){const d=Math.abs(r.first-count*.5);if(r.first>0&&r.first<count&&r.first%3===0&&d<best){best=d;seam=r.first;}}
  if(!seam)return null;
  const first=indexStaticTriangles(data.subarray(0,seam*7)),second=indexStaticTriangles(data.subarray(seam*7));
  if(!first||!second||first.data.byteLength+second.data.byteLength+first.indices.byteLength+second.indices.byteLength>=data.byteLength)return null;
  return [{first:0,count:seam,packed:first},{first:seam,count:count-seam,packed:second}];
}
// Clip a submitted span to one page, expressed in that page's local index
// offsets. A culling span crossing the seam is drawn as two adjacent
// spans, never skipping/reordering triangles or filling new holes.
export function staticPageRange(r:{first:number;count:number},p:{first:number;count:number}){
  const first=Math.max(r.first,p.first),end=Math.min(r.first+r.count,p.first+p.count);
  return end>first?{first:first-p.first,count:end-first}:null;
}
// Keep each independently culled/fading part's exact original order and
// attributes, but upload all of a material family once. Adjacent selected
// parts can share a draw without including even one rejected vertex.
export function packStaticParts(parts:readonly Float32Array[]){
  const data=new Float32Array(parts.reduce((n,p)=>n+p.length,0)),ranges:StaticRange[]=[];
  let at=0;
  for(const p of parts){
    ranges.push({first:at/7,count:p.length/7,bounds:staticBounds(p)});
    data.set(p,at);at+=p.length;
  }
  return {data,ranges};
}
export function appendStaticRange(selected:{first:number;count:number}[],r:{first:number;count:number}){
  if(!r.count)return;
  const prev=selected[selected.length-1];
  if(prev&&prev.first+prev.count===r.first)prev.count+=r.count;
  else selected.push({first:r.first,count:r.count});
}
export function visibleStaticRanges(ranges:readonly StaticRange[],clip:ClipFrustum,riftOpen=0,maxDraws=Infinity){
  const selected:{first:number;count:number}[]=[];
  for(const r of ranges)if(staticVisible(r.bounds,clip,riftOpen)){
    appendStaticRange(selected,r);
  }
  // For a distant opaque layer, fill the smallest skipped gaps first
  // if needed to cap the number of GPU submissions. Drawing invisible
  // extra geometry is always safe; only the performance tradeoff varies.
  while(selected.length>Math.max(1,maxDraws)){
    let best=0,gap=Infinity;
    for(let i=0;i<selected.length-1;i++){
      const n=selected[i+1].first-selected[i].first-selected[i].count;
      if(n<gap){gap=n;best=i;}
    }
    const a=selected[best],b=selected[best+1];
    a.count=b.first+b.count-a.first;selected.splice(best+1,1);
  }
  return selected;
}
