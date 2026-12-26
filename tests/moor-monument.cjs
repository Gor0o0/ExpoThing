const assert=require('node:assert/strict');
const {Buffer}=require('node:buffer');
const dir=process.argv[2],I=require(dir+'/island.js'),S=require(dir+'/scenery.js');
const mesh=S.northMoorStoneCircle().finish(),N=1440;
assert.equal(mesh.length/7,N);
assert(mesh.every(Number.isFinite));
const pt=(i)=>[mesh[i*7],mesh[i*7+1],mesh[i*7+2]];
const triGround=(x,z)=>{const a=Math.floor((x+55)/.625)*.625-55,b=Math.floor((z+55)/.625)*.625-55,u=(x-a)/.625,v=(z-b)/.625;const h00=I.height(a,b),h10=I.height(a+.625,b),h01=I.height(a,b+.625),h11=I.height(a+.625,b+.625);return u>=v?h00*(1-u)+h10*(u-v)+h11*v:h00*(1-v)+h01*(v-u)+h11*u;};
const delta=(a,b)=>a.map((x,i)=>x-b[i]);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
let clearance=Infinity,area=Infinity,rooted=0,samples=0;
const stones=[...I.northMoorStones,{...I.northMoorSign,h:1.28,seed:6}];
for(let k=0;k<stones.length;k++){
 const p=stones[k],first=k*180,baseY=triGround(p.x,p.z);
 for(let i=0;i<180;i++){
  const [x,y,z]=pt(first+i);clearance=Math.min(clearance,p.r-Math.hypot(x-p.x,z-p.z));assert(Math.hypot(x-p.x,z-p.z)<p.r-1e-4);
  assert(y<baseY+p.h+.026&&y>baseY-3.0,'original height envelope');
 }
 for(let i=0;i<8;i++)for(const v of [0,1,5]){
  const [x,y,z]=pt(first+i*6+v);assert(y<=triGround(x,z)+1e-4);rooted++;
 }
 // All 6 closed-surface slabs preserve anchored original collider
 // envelope; because the circle is convex, triangle interpolation
 // stays in it. Sample every triangle as well, including mineral inlay.
 for(let i=0;i<180;i+=3){
  const A=pt(first+i),B=pt(first+i+1),C=pt(first+i+2);
  for(let u=0;u<=8;u++)for(let v=0;v<=8-u;v++){
   const x=(A[0]*(8-u-v)+B[0]*u+C[0]*v)/8,z=(A[2]*(8-u-v)+B[2]*u+C[2]*v)/8;
   assert(Math.hypot(x-p.x,z-p.z)<p.r-1e-4);samples++;
  }
 }
 const glyph=Array.from({length:12},(_,i)=>pt(first+168+i));
 const center=glyph.reduce((a,b)=>a.map((v,i)=>v+b[i]/12),[0,0,0]);
 const d=[center[0]-p.x,center[2]-p.z],goal=k===5?[1,0]:[I.northMoorCircle.x-p.x,I.northMoorCircle.z-p.z];
 assert((d[0]*goal[0]+d[1]*goal[1])/Math.hypot(...d)/Math.hypot(...goal)>.90,'mineral emblem faces walkable courtyard');
}
for(let i=0;i<N;i+=3){const A=pt(i),B=pt(i+1),C=pt(i+2);area=Math.min(area,Math.hypot(...cross(delta(B,A),delta(C,A)))/2);assert(area>1e-6,'finite nondegenerate triangles');}
for(let i=1080;i<N;i++){
 const [x,y,z]=pt(i);assert(Math.abs(y-triGround(x,z)-.065)<2e-5,'paving conforms to actual floor');
 assert(Math.hypot(x-I.northMoorCircle.x,z-I.northMoorCircle.z)<=I.northMoorCircle.r+1e-4);
}
if(process.argv[3]){
 const O=require(process.argv[3]+'/island.js'),OS=require(process.argv[3]+'/scenery.js');
 const old=OS.northMoorStoneCircle().finish();assert.equal(old.length,mesh.length);
 assert(!Buffer.from(old.buffer,old.byteOffset,old.byteLength).equals(Buffer.from(mesh.buffer,mesh.byteOffset,mesh.byteLength)));
 for(const k of ['northMoorStones','northMoorObstacles','obstacles','northMoorCircle','northMoorSign','northMoorTrail','northMoorReturn','northMoorRiseTrail','northMoorRiseReturn','crystalPositions','enemySpawns'])assert.deepEqual(O[k],I[k],k);
 for(const k of ['northMoorTerrain','northMoorFlora','northMoorHeatherBanks','floatingIsletMesh','terrain'])assert.deepEqual(S[k]().finish(),OS[k]().finish(),k+' unchanged');
}
console.log('PASS northern moor sculpted courtyard, '+N+' exact refs, '+samples+' barycentric collider samples, '+rooted+' buried roots, min clearance '+clearance.toFixed(5)+'m, min area '+area.toExponential(3)+', six inward-facing inlays and terrain-conforming paving');
