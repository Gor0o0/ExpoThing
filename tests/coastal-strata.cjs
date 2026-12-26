const assert=require('node:assert/strict');
const path=process.argv[2],oldPath=process.argv[3],A=require(path+'/island.js'),S=require(path+'/scenery.js'),P=require(path+'/static-visibility.js'),{Mesh}=require(path+'/mesh.js');
const surface=(x,z)=>{const a=Math.floor((x+55)/.625)*.625-55,b=Math.floor((z+55)/.625)*.625-55,u=(x-a)/.625,v=(z-b)/.625,h00=A.height(a,b),h10=A.height(a+.625,b),h01=A.height(a,b+.625),h11=A.height(a+.625,b+.625);return u>=v?h00*(1-u)+h10*(u-v)+h11*v:h00*(1-v)+h01*(v-u)+h11*u;};
let refs=0,packed=0;
for(const [list,tall] of [[A.coastWindowStones,true],[A.coastTerraceOutcrops,false]])for(const [i,p] of list.entries()){
 const m=new Mesh();S.coastalStrata(m,p,tall?1.1+i*2.7:1.8+i*2.7,tall);const d=m.finish(),index=P.indexStaticTriangles(d),n=tall?11:8,levels=tall?6:5;
 refs+=d.length/7;assert.equal(d.length/7,n*(levels-1)*6+n*3);assert.equal(index.data.length/7,n*levels+1);packed+=index.data.length/7;
 let buried=0,high=-Infinity;const hues=new Set();
 for(let j=0;j<d.length;j+=7){assert(d.subarray(j,j+7).every(Number.isFinite));const [x,y,z]=d.subarray(j,j+3),ground=surface(x,z);
  assert(Math.hypot(x-p.x,z-p.z)<=p.r+1e-5,'stone leaves collider envelope');
  if(y<ground-.17)buried++;
  high=Math.max(high,y);hues.add(d.subarray(j+3,j+6).map(x=>Math.round(x*255)).join(','));assert.equal(d[j+6],0);
 }
 assert(buried>=n);assert(high>=surface(p.x,p.z)+1.03*p.h&&high<=surface(p.x,p.z)+1.12*p.h);
 assert(hues.size>25,'layered rock shades and moss cap');
 for(let j=0;j<d.length;j+=21){const u=[d[j+7]-d[j],d[j+8]-d[j+1],d[j+9]-d[j+2]],v=[d[j+14]-d[j],d[j+15]-d[j+1],d[j+16]-d[j+2]];assert(Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])>1e-5);}
}
assert.equal(refs,1590);assert.equal(packed,298);
if(oldPath){
 const old=require(oldPath+'/scenery.js'),base=require(oldPath+'/island.js');
 assert.deepEqual(A.coastWindowObstacles,base.coastWindowObstacles);assert.deepEqual(A.coastTerraceObstacles,base.coastTerraceObstacles);
 for(const [k,n] of [['coastWindowMesh',726],['coastTerraceScenery',864]]){
  const before=old[k]().finish(),after=S[k]().finish();
  assert.equal(after.length,before.length);assert.deepEqual(after.subarray(n*7),before.subarray(n*7),'unchanged surrounding flora');
  assert(P.indexStaticTriangles(after).data.length<P.indexStaticTriangles(before).data.length);
 }
 const oldTown=old.village(),newTown=S.village();assert.equal(oldTown.mesh.finish().length,newTown.mesh.finish().length);assert.deepEqual(oldTown.trunks,newTown.trunks);for(let i=0;i<oldTown.crowns.length;i++)assert.deepEqual(oldTown.crowns[i].mesh.finish(),newTown.crowns[i].mesh.finish());
}
console.log('PASS six coastal strata, 1590 exact refs, shared 298 vertices, buried foundations, physical bounds and original flora/town');
const {Game}=require(path+'/play.js');
const roads=[[
 [-1,24],[-8,23],[-17,26],[-25,17],...A.coastRavineTrail
],[
 [-2.6,25.6],[-4,30.5],[-6.12,29.5],[-8.5,32.6],[-11.8,34.2],[-16,34.2],[-20,32.4],[-25,29],...A.coastTerraceTrail
]];
let routeCount=0;
for(const road of roads)for(const hz of [20,30,60,120])for(const hero of [0,1])for(const sprint of [false,true]){
 const g=new Game();g.hero=hero;
 const base=oldPath?new (require(oldPath+'/play.js').Game)():new Game();base.hero=hero;
 function steer(g,x,z){g.yaw=0;g.run=sprint;for(let i=0;i<30*hz;i++){const dx=x-g.x,dz=z-g.z,d=Math.hypot(dx,dz);if(d<.45&&!g.air){g.stickX=g.stickY=0;g.run=false;return;}g.stickX=dx/d;g.stickY=dz/d;g.update(1/hz);}assert.fail('blocked coast route '+[x,z,g.x,g.z]);}
 for(const a of [g,base])for(const p of road)steer(a,...p);assert.deepEqual({...g},{...base});assert(g.hp>0&&!g.air&&!g.shoreRecoveryCount);
 for(const a of [g,base])for(const p of [...road].reverse().concat([[0,20]]))steer(a,...p);assert.deepEqual({...g},{...base});assert(g.hp>0&&!g.air&&!g.shoreRecoveryCount);routeCount++;
}
console.log('PASS '+routeCount+' ravine and terrace full round trips (two heroes, four rates, walk/sprint)');
