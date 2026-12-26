const assert=require('node:assert/strict');
const dir=process.argv[2],{archipelago}=require(dir+'/landscape.js'),{staticBounds}=require(dir+'/static-visibility.js');
const spans=[],rendered=archipelago(spans).finish();assert.equal(spans.length,63);assert.equal(rendered.length,715092);
const view=(m,s)=>m.subarray(s.first*7,(s.first+s.count)*7);
const bounds=spans.map(s=>staticBounds(view(rendered,s)));
// Nonplayable archipelago never intersects the connected dry-north guard.
const gap=(b,min,max)=>Math.hypot(Math.max(min[0]-b.max[0],b.min[0]-max[0],0),Math.max(min[1]-b.max[2],b.min[2]-max[1],0));
for(const [i,b] of bounds.entries())assert(gap(b,[-39,-66.5],[-17,-39])>=10,'backdrop crowds north dry land '+i);
for(const i of [7,8,10,23])assert(gap(bounds[9],[bounds[i].min[0],bounds[i].min[2]],[bounds[i].max[0],bounds[i].max[2]])>0);
assert(bounds[9].max[0]<-51);
assert(bounds[5].min[0]>81);
for(const i of [4,6,7])assert(gap(bounds[5],[bounds[i].min[0],bounds[i].min[2]],[bounds[i].max[0],bounds[i].max[2]])>0);
// All playable dry terrain samples, including any subsequently merged
// connected extension, stay at least ten metres from the moved landforms.
const {height}=require(dir+'/island.js'),{worldContains}=require(dir+'/world-regions.js');
for(let x=-100;x<=100;x+=.5)for(let z=-90;z<=80;z+=.5){
 if(height(x,z)<=.75||!worldContains('mainland',x,z)&&!worldContains('islet',x,z))continue;
 for(const i of [5,9])assert(gap(bounds[i],[x,z],[x,z])>=10,'decorative landform near dry world '+i+': '+x+','+z);
}
if(process.argv[3]){
  const oldSpans=[],old=require(process.argv[3]+'/landscape.js').archipelago(oldSpans).finish();assert.deepEqual(spans,oldSpans);
  let changed=0,unchanged=0;
  for(const [i,s] of spans.entries()){
    const a=view(old,s),b=view(rendered,s);
    if(i>=51){assert.deepEqual(a,b,'exact clouds');unchanged++;continue;}
    assert.notDeepEqual(a,b,'each stone island has real relief');changed++;
    const before=staticBounds(a),after=bounds[i],shift=i===9?-12:i===5?20:0;
    for(const k of [0,2]){const d=k===0?shift:0;assert(after.min[k]>=before.min[k]+d-1e-4&&after.max[k]<=before.max[k]+d+1e-4,'XZ footprint must not expand');}
    const afloat=i>=43,n=afloat?22:28;
    // First strip consists entirely of the two shoreline rings. Their
    // exact positions, colors and wind data are retained (two translations).
    for(let j=0;j<n*6*7;j+=7){assert(Math.abs(a[j]+shift-b[j])<2e-5);assert.deepEqual(a.subarray(j+1,j+7),b.subarray(j+1,j+7));}
    // Closed underside of floating islands shares exact shoreline rim.
    if(afloat){for(let j=n*17*3*7;j<(n*17+n*7)*3*7;j++)assert.equal(a[j],b[j]);}
    for(let j=0;j<b.length;j+=21){
      const x=[b[j+7]-b[j],b[j+8]-b[j+1],b[j+9]-b[j+2]],y=[b[j+14]-b[j],b[j+15]-b[j+1],b[j+16]-b[j+2]];
      assert(Math.hypot(x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0])>1e-7,'nondegenerate landform');
      assert.equal(b[j+6],0);assert.equal(b[j+13],0);assert.equal(b[j+20],0);
    }
  }
  assert.equal(changed,51);assert.equal(unchanged,12);
}
console.log('PASS 51 folded landforms, exact original shoreline except two offshore translations, unchanged bounds/budget/clouds, minimum 10m northern dry guard');
