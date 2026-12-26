const assert=require('node:assert/strict');
const {Buffer}=require('node:buffer');
const path=process.argv[2],S=require(path+'/scenery.js'),A=require(path+'/island.js'),{indexStaticTriangles}=require(path+'/static-visibility.js');
const oldPath=process.argv[3],O=oldPath?require(oldPath+'/scenery.js'):undefined;
const eq=(a,b)=>a.length===b.length&&Buffer.from(a.buffer,a.byteOffset,a.byteLength).equals(Buffer.from(b.buffer,b.byteOffset,b.byteLength));
assert.equal(S.terrainNormalLight(0,0),0);
// Same fixed sun direction as the sky/water: south-east and north-west
// opposing slopes exchange direct light, while steep occluded gradients
// retain finite, bounded ambient daylight. This is a true unit normal.
assert(S.terrainNormalLight(1,0)>S.terrainNormalLight(-1,0)+.35);
assert(S.terrainNormalLight(0,-1)>S.terrainNormalLight(0,1)+.15);
assert(S.terrainNormalLight(.7,-.35)>S.terrainNormalLight(1.7,-.85));
let min=Infinity,max=-Infinity;
for(let x=-5;x<=5;x+=.05)for(let z=-5;z<=5;z+=.05){const t=S.terrainNormalLight(x,z);assert(Number.isFinite(t));min=Math.min(min,t);max=Math.max(max,t);assert(t>=-.82&&t<=.161);}
const d=S.terrain().finish();assert.equal(d.length/7,186654);const packed=indexStaticTriangles(d);assert(packed&&packed.indices.length===186654&&packed.data.length/7===36392);
let colors=0,rgbDiff=0,exactShore=0,exactOuter=0;
if(O){const a=O.terrain().finish();assert.equal(a.length,d.length);
 for(let i=0;i<d.length;i+=7){assert(d[i]===a[i]&&d[i+1]===a[i+1]&&d[i+2]===a[i+2]&&d[i+6]===a[i+6],'terrain positions/wind exactly unchanged');const q=d[i+1]<=.90,r=A.radius(d[i],d[i+2])>=47.8;if(q)exactShore++;if(r)exactOuter++;
  if(!eq(a.subarray(i+3,i+6),d.subarray(i+3,i+6))){assert(!q&&!r,'only interior vegetation/terrain light and shadows');colors++;for(let k=3;k<6;k++)rgbDiff+=Math.abs(d[i+k]-a[i+k]);}
 }
 assert(colors>85000&&colors<130000&&exactShore>10000&&exactOuter>40000);
 const newV=S.village(),oldV=O.village();assert(eq(newV.mesh.finish(),oldV.mesh.finish()));assert.deepEqual(newV.trunks,oldV.trunks);for(const [i,p] of newV.crowns.entries())assert(eq(p.mesh.finish(),oldV.crowns[i].mesh.finish()));
 const newer=S.meadow(),older=O.meadow();for(let i=0;i<newer.length;i++)assert(eq(newer[i].mesh.finish(),older[i].mesh.finish()));
 for(const name of ['eastRangeTerrain','northTerraceTerrain','westValleyTerrain','amberCrestTerrain','northMoorTerrain','springWaterMesh','cascadeWaterMesh'])assert(eq(S[name]().finish(),O[name]().finish()),name+' unchanged');
}
assert(d.every(Number.isFinite));for(let i=0;i<d.length;i+=7)for(let k=3;k<6;k++)assert(d[i+k]>=0&&d[i+k]<=1);
console.log('PASS actual terrain-normal daylight range '+min.toFixed(3)+'..'+max.toFixed(3)+', '+colors+' local RGB refs changed (mean RGB '+(rgbDiff/Math.max(1,3*colors)).toFixed(4)+'), '+exactShore+' shore / '+exactOuter+' outer refs exact, position/wind/mesh/index/grass/town/water unchanged');
