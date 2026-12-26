const assert=require('node:assert/strict');
const {Buffer}=require('node:buffer');
const dir=process.argv[2],S=require(dir+'/scenery.js'),A=require(dir+'/island.js'),V=require(dir+'/static-visibility.js');
const surface=(X,Z)=>{const a=(X+55)/.625,b=(Z+55)/.625,i=Math.floor(a),j=Math.floor(b),u=a-i,v=b-j,x=i*.625-55,z=j*.625-55;const H=(dx,dz)=>A.height(x+.625*dx,z+.625*dz);return u>=v?H(0,0)*(1-u)+H(1,0)*(u-v)+H(1,1)*v:H(0,0)*(1-v)+H(0,1)*(v-u)+H(1,1)*u;};
const dist=(x,z,path)=>Math.min(...path.slice(1).map(([X,Z],i)=>{const [a,b]=path[i],dx=X-a,dz=Z-b,t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)));return Math.hypot(x-a-dx*t,z-b-dz*t);}));
const eq=(f,g)=>f.length===g.length&&Buffer.from(f.buffer,f.byteOffset,f.byteLength).equals(Buffer.from(g.buffer,g.byteOffset,g.byteLength));
const isForest=(x,z)=>x>=-21.6&&x<=-1.6&&z>=-38.8&&z<=-17.4;
const color=(a,i)=>(Math.round(a[i+3]*255)<<16)|(Math.round(a[i+4]*255)<<8)|Math.round(a[i+5]*255);
const letter=new Set([0x65523b,0x76513a]),tiles=S.meadow();
let min=Infinity,max=-Infinity,area=Infinity,n=0,samples=0,clear=Infinity,trail=Infinity;
for(const t of tiles){const a=t.mesh.finish();for(let i=0;i<a.length;i+=21){
 if(!letter.has(color(a,i)))continue;n++;
 const A0=[a[i],a[i+1],a[i+2]],B=[a[i+7]-A0[0],a[i+8]-A0[1],a[i+9]-A0[2]],C=[a[i+14]-A0[0],a[i+15]-A0[1],a[i+16]-A0[2]];
 assert.equal(a[i+6],0);assert.equal(a[i+13],0);assert.equal(a[i+20],0);
 area=Math.min(area,Math.hypot(B[1]*C[2]-B[2]*C[1],B[2]*C[0]-B[0]*C[2],B[0]*C[1]-B[1]*C[0]));
 for(let j=0;j<=8;j++)for(let k=0;k<=8-j;k++){
  const x=A0[0]+B[0]*j/8+C[0]*k/8,y=A0[1]+B[1]*j/8+C[1]*k/8,z=A0[2]+B[2]*j/8+C[2]*k/8,off=y-surface(x,z);
  assert(isForest(x,z));samples++;min=Math.min(min,off);max=Math.max(max,off);
  clear=Math.min(clear,...A.obstacles.map(([X,Z,r])=>Math.hypot(X-x,Z-z)-r));
  trail=Math.min(trail,...[A.forestTrail,A.forestLinkNorth,A.forestLinkSouth,A.northArchTrail,A.elderGroveTrail].map(p=>dist(x,z,p)));
 }
}}
assert.equal(n,270);assert(area>.02&&min>.019&&max<.047&&clear>.08&&trail>.28,'low grounded leaves, no blocker or false floating object');
const terrain=S.terrain().finish();assert.equal(terrain.length/7,186654);
assert.equal(tiles.reduce((v,t)=>v+t.mesh.finish().length/7,0),240495);
assert.equal(V.indexStaticTriangles(terrain).data.length/7,36392);
for(let x=-25;x<=3;x+=.25)for(let z=-42;z<=-12;z+=.25){const b=S.forestLeafBed(x,z);assert(Number.isFinite(b)&&b>=0&&b<=1);if(x<=-21||x>=-2.25||z<=-38.2||z>=-18)assert.equal(b,0);}
if(process.argv[3]){
 const old=process.argv[3],O=require(old+'/scenery.js'),OA=require(old+'/island.js'),ot=O.terrain().finish(),og=O.meadow();assert.deepEqual(A.obstacles,OA.obstacles);assert.deepEqual(require(dir+'/world-regions.js').WORLD_MAP,require(old+'/world-regions.js').WORLD_MAP);
 assert.deepEqual(A.forestTrail,OA.forestTrail);assert.deepEqual(A.forestLinkNorth,OA.forestLinkNorth);assert.deepEqual(A.forestLinkSouth,OA.forestLinkSouth);
 let terrainRGB=0,grassRGB=0,changedGeometry=0;
 for(let i=0;i<terrain.length;i+=7){for(const k of [0,1,2,6])assert.equal(terrain[i+k],ot[i+k]);if(!eq(terrain.subarray(i+3,i+6),ot.subarray(i+3,i+6))){assert(isForest(terrain[i],terrain[i+2]));terrainRGB++;}}
 for(let j=0;j<tiles.length;j++){const a=tiles[j].mesh.finish(),b=og[j].mesh.finish();assert.equal(a.length,b.length);
  for(let i=0;i<a.length;i+=21){
   const changed=!eq(a.subarray(i,i+21),b.subarray(i,i+21));if(!changed)continue;
   for(let k=0;k<21;k+=7){
    const geom=[0,1,2,6].some(q=>a[i+k+q]!==b[i+k+q]);
    if(geom){assert(letter.has(color(a,i)),'geometry is only fallen leaf exchange');assert.equal(b[i+20],Math.fround(.09));changedGeometry++;}
    if(!eq(a.subarray(i+k+3,i+k+6),b.subarray(i+k+3,i+k+6)))grassRGB++;
    assert(isForest(a[i+k],a[i+k+2])&&isForest(b[i+k],b[i+k+2]));
   }
  }
 }
 assert.equal(changedGeometry,n*3);assert(terrainRGB>3000&&grassRGB>3000);
 const ov=O.village(),v=S.village();assert(eq(v.mesh.finish(),ov.mesh.finish()));for(const [i,t] of v.crowns.entries())assert(eq(t.mesh.finish(),ov.crowns[i].mesh.finish()));
 assert(eq(S.springWaterMesh().finish(),O.springWaterMesh().finish()));assert(eq(S.cascadeWaterMesh().finish(),O.cascadeWaterMesh().finish()));
 console.log('Exact terrain physical attributes, village/crowns, water meshes, all routes/collision; '+terrainRGB+' terrain RGB refs, '+grassRGB+' grass RGB refs, '+changedGeometry+' grass refs reused as leaves.');
}
console.log('PASS '+n+' fallen leaf triangles, '+samples+' barycentric ground samples '+min.toFixed(3)+'–'+max.toFixed(3)+'m, '+clear.toFixed(3)+'m clearance from collider, '+trail.toFixed(3)+'m from any route center; original terrain and grass budgets.');
