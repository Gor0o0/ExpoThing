const assert=require('node:assert/strict'),{mat4}=require('gl-matrix'),{performance}=require('node:perf_hooks'),{readdirSync,readFileSync}=require('node:fs');
const dir=process.argv[2],V=require(dir+'/static-visibility.js'),S=require(dir+'/scenery.js');
const old=process.argv[3]?require(process.argv[3]+'/static-visibility.js'):null;
const t=V.partitionStaticTriangles(S.terrain().finish()),v=S.village(),mesh=v.mesh.finish(),end=v.trunks.reduce((n,r)=>n+r.count,0);
const layers=[{ref:V.refineStaticRanges(t.data,t.ranges,192),cap:Infinity,rift:true},{ref:V.refineStaticRanges(mesh,V.orderedStaticRanges(mesh,end),96),cap:4,rift:false}];
const scenes=[];
for(const pos of [[0,20],[-74,2.1],[-26,-58.8],[60,-44],[12,-28],[-12,-30.3]])for(let i=0;i<16;i++){
 const a=i*Math.PI/8,roll=(i%3-1)*.12,pitch=.12+(i%4)*.18,dist=6+i%3*3,view=mat4.create(),proj=mat4.create();
 mat4.perspective(proj,i%2===0?1:1.22,i%2===0?2.16:.65,.075,720);
 mat4.lookAt(view,[pos[0]+Math.sin(a)*dist,4+Math.sin(pitch)*dist,pos[1]+Math.cos(a)*dist],[pos[0],4,pos[1]],[-Math.cos(a)*roll,1,Math.sin(a)*roll]);mat4.multiply(proj,proj,view);
 scenes.push({clip:V.clipFrustum(proj),rift:i%3===0?1:0});
}
// Optional actual final Game renderer projections, including cinematic
// roll and ground handoff. No synthetic projection is used for these.
if(process.argv[4])for(const f of readdirSync(process.argv[4]).filter(f=>f.endsWith('-old.json'))){
 const {projection,rift}=JSON.parse(readFileSync(process.argv[4]+'/'+f,'utf8'));
 if(projection?.length===16)scenes.push({clip:V.clipFrustum(projection),rift});
}
let oldSupport=0,newSupport=0,oldChild=0,newChild=0,children=0,overlap=0,checks=0;
function support(b,[x,y,z,w],pad,high){
 const a=high?b.max:b.min,c=high?b.min:b.max,p=high?pad:-pad;
 return w+x*(x>=0?a[0]+p:c[0]-p)+y*(y>=0?a[1]+p:c[1]-p)+z*(z>=0?a[2]+p:c[2]-p);
}
const pad=(b,r)=>.05+1.63*b.maxWind+.90*Math.max(0,r);
function coarseCount(b,clip,r,masked){
 const p=pad(b,r);let inside=true,mask=0,n=0;
 if(!b.count)return {mask:-1,n};
 for(let i=0;i<clip.length;i++){
  n++;if(support(b,clip[i],p,true)<0)return {mask:-1,n};
  if(masked||inside){n++;if(support(b,clip[i],p,false)<0){inside=false;mask|=1<<i;}}
 }
 return {mask:masked?mask:inside?0:1,n};
}
function fineCount(b,clip,r,mask){
 const p=pad(b,r);let n=0,v=true;
 for(let i=0;i<clip.length;i++)if(mask&(1<<i)){n++;if(support(b,clip[i],p,true)<0){v=false;break;}}
 return {n,v};
}
for(const scene of scenes)for(const l of layers){
 const r=l.rift?scene.rift:0,{clip}=scene;
 if(old)assert.deepEqual(V.visibleRefinedStaticRanges(l.ref,clip,r,l.cap),old.visibleRefinedStaticRanges(l.ref,clip,r,l.cap),'exact ordered ranges');
 for(const {coarse,children:fine} of l.ref){
  const before=coarseCount(coarse.bounds,clip,r,false),after=coarseCount(coarse.bounds,clip,r,true);
  oldSupport+=before.n;newSupport+=after.n;
  assert.equal(V.staticClipMask(coarse.bounds,clip,r),after.mask);
  assert.equal(before.mask<0,after.mask<0);assert.equal(before.mask===0,after.mask===0);
  if(after.mask<=0)continue;
  overlap++;
  for(const child of fine){
   const b=child.bounds;
   for(let k=0;k<3;k++)assert(b.min[k]>=coarse.bounds.min[k]&&b.max[k]<=coarse.bounds.max[k]);
   assert(b.maxWind<=coarse.bounds.maxWind);
   const full=fineCount(b,clip,r,63),masked=fineCount(b,clip,r,after.mask);
   assert.equal(full.v,masked.v);assert.equal(masked.v,V.staticVisible(b,V.staticMaskPlanes(clip,after.mask),r));assert.equal(full.v,V.staticVisible(b,clip,r));
   oldSupport+=full.n;newSupport+=masked.n;oldChild+=full.n;newChild+=masked.n;children++;
  }
 }
 checks++;
}
assert(children>10000&&overlap>100&&newSupport<oldSupport&&newChild<oldChild);
// Fail-open for invalid camera, invalid bounds and nonstandard frustum.
const simple=V.staticBounds(new Float32Array([0,0,0,0,0,0,0]));
const invalid={...simple,min:[NaN,0,0]},clip=V.clipFrustum(mat4.create());
assert.equal(V.staticClipMask(invalid,clip),63);assert(V.staticVisible(invalid,V.staticMaskPlanes(clip,63),0));
const long=Array.from({length:31},(_,i)=>i===30?[1,0,0,0]:[0,0,0,1]);
assert.equal(V.staticClipMask(simple,long),-2);assert.equal(V.staticVisible(simple,V.staticMaskPlanes(long,-2),0),V.staticVisible(simple,long));
assert.deepEqual(V.clipFrustum(Float32Array.from({length:16},()=>NaN)),[]);
assert.equal(V.staticClipMask(simple,[]),0);
const pct=(a,b)=>((a-b)*100/a).toFixed(2);
console.log('PASS '+checks+' layer/camera scenarios, '+overlap+' partially visible parent bounds, '+children+' child comparisons, identical cull ranges; child support evaluations '+oldChild+'→'+newChild+' (-'+pct(oldChild,newChild)+'%), all support evaluations '+oldSupport+'→'+newSupport+' (-'+pct(oldSupport,newSupport)+'%).');
if(old&&process.env.BENCH_FRUSTUM==='1'){
 // Alternating whole-sweep benchmark, warmups before collection.
 // This is Node CPU culling only, not a GPU or a physical phone FPS.
 let blackhole=0;
 const run=(api,n)=>{const a=performance.now();for(let j=0;j<n;j++)for(const p of scenes)for(const l of layers)blackhole+=api.visibleRefinedStaticRanges(l.ref,p.clip,l.rift?p.rift:0,l.cap).length;return (performance.now()-a)/n;};
 run(old,6);run(V,6);const a=[],b=[];
 for(let i=0;i<9;i++){if(i%2){b.push(run(V,4));a.push(run(old,4));}else{a.push(run(old,4));b.push(run(V,4));}}
 const median=x=>[...x].sort((a,b)=>a-b)[Math.floor(x.length/2)];
 console.log(JSON.stringify({oldMs:a,newMs:b,medianOld:median(a),medianNew:median(b),medianGain:pct(median(a),median(b)),blackhole}));
}
