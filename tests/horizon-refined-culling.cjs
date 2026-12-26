const assert=require('node:assert/strict'),{mat4}=require('gl-matrix');
const dir=process.argv[2],V=require(dir+'/static-visibility.js'),{archipelago}=require(dir+'/landscape.js');
const spans=[],data=archipelago(spans).finish(),coarse=spans.map(r=>({...r,bounds:V.staticBounds(data.subarray(r.first*7,(r.first+r.count)*7))}));
const fine=V.refineStaticRanges(data,coarse,192);
assert.equal(spans.length,63);assert.equal(data.length/7,102156);
for(const {coarse,children} of fine){
 let first=coarse.first;for(const c of children){
  assert.equal(first,c.first);assert.equal(c.count%3,0);assert.equal(c.bounds.count,c.count);first+=c.count;
  for(let k=0;k<3;k++)assert(c.bounds.min[k]>=coarse.bounds.min[k]&&c.bounds.max[k]<=coarse.bounds.max[k]);
  assert(c.bounds.maxWind<=coarse.bounds.maxWind);
 }
 assert.equal(first,coarse.first+coarse.count);
}
const refs=a=>a.reduce((n,r)=>n+r.count,0),covers=(runs,r)=>runs.some(x=>x.first<=r.first&&x.first+x.count>=r.first+r.count);
let old=0,newRefs=0,reduced=0,maxDelta=0,n=0;const scenes=[];
for(const pos of [[0,20],[-74,2.1],[-26,-58.8],[60,-44],[12,-28],[-12,-30.3],[2,64],[43,-8]])for(let i=0;i<24;i++){
 const a=i*Math.PI/12,roll=(i%3-1)*.12,pitch=-.36+(i%6)*.20,dist=6+i%3*3,view=mat4.create(),proj=mat4.create();
 mat4.perspective(proj,i%2===0?1:1.22,i%2===0?2.16:.65,.075,720);
 mat4.lookAt(view,[pos[0]+Math.sin(a)*dist,4+Math.sin(pitch)*dist,pos[1]+Math.cos(a)*dist],[pos[0],4,pos[1]],[-Math.cos(a)*roll,1,Math.sin(a)*roll]);mat4.multiply(proj,proj,view);
 const clip=V.clipFrustum(proj),before=V.visibleStaticRanges(coarse,clip,0,3),after=V.visibleRefinedStaticRanges(fine,clip,0,3);
 assert(after.length<=before.length&&after.length<=3&&refs(after)<=refs(before),'preserve three-draw cap and reference budget');
 let last=0;for(const r of after){assert(r.first>=last&&r.first%3===0&&r.count%3===0);last=r.first+r.count;}
 for(const p of fine)for(const child of p.children)if(V.staticVisible(child.bounds,clip,0))assert(covers(after,child),'visible horizon child omitted');
 n++;old+=refs(before);newRefs+=refs(after);if(refs(after)<refs(before)){reduced++;maxDelta=Math.max(maxDelta,refs(before)-refs(after));}
 scenes.push(clip);
}
assert.deepEqual(V.visibleRefinedStaticRanges(fine,V.clipFrustum(new Float32Array(16).fill(NaN)),0,3),[{first:0,count:data.length/7}]);
assert(reduced>n/3&&newRefs<old);
console.log('PASS '+n+' varied camera projections, '+reduced+' reduced, '+old+' → '+newRefs+' horizon refs (-'+((old-newRefs)*100/old).toFixed(2)+'%), max saved '+maxDelta+', all visible child bounds retained, <=3 draws, fail open.');
if(process.env.BENCH_HORIZON==='1'){
 const {performance}=require('node:perf_hooks'),runs=[],all=[];let total=0;
 const trial=(fn)=>{const t=performance.now();for(let j=0;j<20;j++)for(const c of scenes)total+=fn(c).length;return (performance.now()-t)/(scenes.length*20);};
 const a=c=>V.visibleStaticRanges(coarse,c,0,3),b=c=>V.visibleRefinedStaticRanges(fine,c,0,3);
 trial(a);trial(b);for(let i=0;i<7;i++){if(i%2){runs.push(trial(a));all.push(trial(b));}else{all.push(trial(b));runs.push(trial(a));}}
 const median=x=>x.sort((a,b)=>a-b)[3];console.log('Node CPU selection only median ms per camera old/new',median(runs),median(all),total);
}
