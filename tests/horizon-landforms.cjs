const assert=require('node:assert/strict');
const {archipelago}=require(process.argv[2]+'/landscape.js');
const spans=[],data=archipelago(spans).finish();
assert.equal(data.length,715092);assert.equal(spans.length,63);assert.deepEqual(data,archipelago().finish());
let cursor=0,min=Infinity,max=0,trees=0,grounded=0;
for(const span of spans){
  assert.equal(span.first,cursor);cursor+=span.count;
  const d=data.subarray(span.first*7,(span.first+span.count)*7);
  for(let i=0;i<d.length;i+=7){assert(d.subarray(i,i+7).every(Number.isFinite));const r=Math.hypot(d[i],d[i+2]);min=Math.min(min,r);max=Math.max(max,r);}
  // The documented span layouts keep the same near/floating meshes and
  // tree triangle counts. Raycast against each actual top mesh to check
  // all evergreen base points instead of trusting nominal y.
  const tris=span.count/3;
  const n=tris===644?28:tris===600?22:0;
  if(!n)continue;
  const top=n*17,treeCount=n===28?7:3,start=tris-treeCount*24;
  const surface=(x,z)=>{
    let y=-Infinity;
    for(let i=0;i<top*21;i+=21){
      const ax=d[i],ay=d[i+1],az=d[i+2],ux=d[i+7]-ax,uz=d[i+9]-az,vx=d[i+14]-ax,vz=d[i+16]-az,dx=x-ax,dz=z-az;
      const det=ux*vz-uz*vx;if(Math.abs(det)<1e-8)continue;
      const s=(dx*vz-dz*vx)/det,t=(ux*dz-uz*dx)/det;
      if(s>=-1e-6&&t>=-1e-6&&s+t<=1+1e-6)y=Math.max(y,ay+s*(d[i+8]-ay)+t*(d[i+15]-ay));
    }
    return y;
  };
  if(n===28){
    // Nine wooded islands, fourteen staggered evergreen forms each.
    // Two 12-triangle trees replace the old 24-triangle cluster.
    const treeRoots=[];
    for(let tree=0;tree<14;tree++){
      trees++;let cx=0,cz=0;
      for(let j=0;j<4;j++){
        const i=(start+tree*12+j*3)*21;
        for(const v of [0,1]){
          const k=i+v*7,y=surface(d[k],d[k+2]);assert(Number.isFinite(y));
          assert(Math.abs(y-d[k+1]-.28)<1e-3,'evergreen root not seated on true slope');grounded++;
        }
        // Every shoulder and tip is connected to its actual rooted
        // lower ring and has visible height over the corresponding floor.
        const h=i+2*7,y=surface(d[h],d[h+2]);assert(Number.isFinite(y));
        assert(d[h+1]>y-.24,'buried evergreen shoulder');
        const t=i+2*21+2*7,ty=surface(d[t],d[t+2]);assert(Number.isFinite(ty));
        assert(d[t+1]-ty>.62&&d[t+1]-ty<4.5,'evergreen tip outside natural height range');
        cx+=d[i];cz+=d[i+2];
      }
      treeRoots.push([cx/4,cz/4]);
    }
    for(let i=0;i<treeRoots.length;i++)for(let j=i+1;j<treeRoots.length;j++){
      assert(Math.hypot(treeRoots[i][0]-treeRoots[j][0],treeRoots[i][1]-treeRoots[j][1])>.35,'duplicate evergreen centre');
    }
    continue;
  }
  for(let tree=0;tree<treeCount;tree++){
    trees++;
    for(let j=0;j<6;j++)for(let v=0;v<3;v++){
      const i=(start+tree*24+j*4+1)*21+v*7;
      const y=surface(d[i],d[i+2]);assert(Number.isFinite(y));
      assert(Math.abs(y-d[i+1]-.58)<1e-3,'cypress base not seated on true slope');grounded++;
    }
  }
}
assert.equal(cursor,data.length/7);assert(min>65&&max<280);assert.equal(trees,138);assert.equal(grounded,1224);
console.log('PASS: unchanged span/triangle budget and shore safety, 138 evergreens grounded at all 1224 sampled base vertices');
