const assert=require('node:assert/strict');
const {Buffer}=require('node:buffer');
const dir=process.argv[2],S=require(dir+'/scenery.js'),A=require(dir+'/island.js'),V=require(dir+'/static-visibility.js'),{Game}=require(dir+'/play.js');
const {x,z,r}=A.headlandCairn,a=S.headlandBeacon().finish(),y=A.height(x,z);
const surface=(X,Z)=>{const ix=Math.floor((X+55)/.625),iz=Math.floor((Z+55)/.625),u=(X+55)/.625-ix,v=(Z+55)/.625-iz,px=ix*.625-55,pz=iz*.625-55;
 const h=(dx,dz)=>A.height(px+dx*.625,pz+dz*.625);return u>=v?h(0,0)*(1-u)+h(1,0)*(u-v)+h(1,1)*v:h(0,0)*(1-v)+h(0,1)*(v-u)+h(1,1)*u;};
assert.equal(a.length/7,1104);assert(A.obstacles.includes(A.headlandObstacle));
let minMargin=Infinity,minClear=Infinity,below=0,samples=0,area=Infinity;
for(let i=0;i<a.length;i+=21){
 const p=[...a.subarray(i,i+3)],q=[...a.subarray(i+7,i+10)],s=[...a.subarray(i+14,i+17)],u=q.map((v,k)=>v-p[k]),v=s.map((v,k)=>v-p[k]);
 area=Math.min(area,Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]));
 for(let l=0;l<=8;l++)for(let m=0;m<=8-l;m++){
  const t=l/8,w=m/8,X=p[0]+u[0]*t+v[0]*w,Y=p[1]+u[1]*t+v[1]*w,Z=p[2]+u[2]*t+v[2]*w,d=Math.hypot(X-x,Z-z);
  assert(Number.isFinite(X+Y+Z));samples++;
  if(i<1056*7){minMargin=Math.min(minMargin,r-d);if(i<240*7&&Y<surface(X,Z)-.035)below++;}
  else if(d>r)minClear=Math.min(minClear,Y-surface(X,Z));
 }
}
assert(area>1e-5&&minMargin>.04&&minClear>2.20&&below>100,'nondegenerate slate, grounded footing, collision envelope, cloth clears player');
assert(Math.abs(V.staticBounds(a).max[1]-(y+2.55))<1e-5);
const v=S.village(),mesh=v.mesh.finish(),end=v.trunks.reduce((n,t)=>n+t.count,0),pack=d=>V.indexTownPages(d,V.orderedStaticRanges(d,end)).reduce((n,p)=>n+p.packed.data.byteLength+p.packed.indices.byteLength,0);
assert.equal(mesh.length/7,184500);
if(process.argv[3]){
 const old=process.argv[3],O=require(old+'/island.js'),OS=require(old+'/scenery.js'),ov=OS.village(),om=ov.mesh.finish();
 const eq=(f,g)=>f.length===g.length&&Buffer.from(f.buffer,f.byteOffset,f.byteLength).equals(Buffer.from(g.buffer,g.byteOffset,g.byteLength));
 assert.deepEqual(A.obstacles,O.obstacles);assert.deepEqual(A.headlandTrail,O.headlandTrail);assert.deepEqual(require(dir+'/world-regions.js').WORLD_MAP,require(old+'/world-regions.js').WORLD_MAP);
 assert(eq(S.terrain().finish(),OS.terrain().finish()));
 const oldMeadow=OS.meadow();for(const [i,t] of S.meadow().entries())assert(eq(t.mesh.finish(),oldMeadow[i].mesh.finish()));
 for(const [i,t] of v.crowns.entries())assert(eq(t.mesh.finish(),ov.crowns[i].mesh.finish()));
 let changed=0,first=-1,last=-1;for(let i=0;i<mesh.length;i+=7)if(!eq(mesh.subarray(i,i+7),om.subarray(i,i+7))){if(first<0)first=i;last=i;changed++;assert(Math.hypot(mesh[i]-x,mesh[i+2]-z)<1.25);}
 assert(changed>900&&last-first<1104*7&&mesh.length===om.length);assert(pack(mesh)<=pack(om));
 console.log('Exact terrain/grass/crowns/map/collision; only '+changed+' beacon refs changed, town packed '+pack(om)+'→'+pack(mesh)+' bytes');
}
const road=[[0,20],[2,27],[14,29],[23.6,27.5],[29,20],[34,13],...A.headlandTrail];
let count=0;
for(const hero of [0,1])for(const hz of [20,30,60,120])for(const sprint of [false,true]){
 const g=new Game();g.hero=hero;
 for(const [X,Z] of [...road.slice(1),...road.slice(0,-1).reverse()]){
  g.run=sprint;let ok=false;
  for(let i=0;i<40*hz;i++){const dx=X-g.x,dz=Z-g.z,d=Math.hypot(dx,dz);if(d<.30){g.stickX=g.stickY=0;g.run=false;if(!g.air){ok=true;break;}}else{g.stickX=dx/d;g.stickY=dz/d;}g.update(1/hz);}
  assert(ok&&g.hp===5&&!g.shoreRecoveryCount&&!g.travelCount,'headland safe ascent/return');
 }
 assert(Math.hypot(g.x,g.z-20)<.35);count++;
}
console.log('PASS '+samples+' barycentric samples, '+below+' buried points, min collider clearance '+minMargin.toFixed(3)+'m, free pennant clearance '+minClear.toFixed(3)+'m, minimum triangle area2 '+area.toExponential(3)+'; '+count+' complete headland hero/rate/pace routes');
