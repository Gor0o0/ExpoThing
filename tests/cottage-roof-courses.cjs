const assert=require('node:assert/strict');
const path=process.argv[2],oldPath=process.argv[3],A=require(path+'/island.js'),S=require(path+'/scenery.js');
const old=oldPath?require(oldPath+'/scenery.js'):null;
let total=0;
for(const [x,z,s=0] of [...A.houses,...A.mills]){
 const b=S.cottageMesh(x,z,s).finish(),size=A.cottageSize(x,z,s),h=size.h+A.height(x,z),r=size.r,R=r+.49;
 // The last 324 refs are roof and finial; 216 roof refs are modified.
 const start=b.length-324*7,end=start+216*7,roof=b.subarray(start,end);
 assert.equal(roof.length,216*7);total+=roof.length/7;
 if(old&&s){const a=old.cottageMesh(x,z,s).finish();assert.equal(a.length,b.length);assert.deepEqual(a.slice(-324*7),b.slice(-324*7),'unchanged mill roof and finial');}
 if(!s)assert(size.w>=3.25&&size.w<=3.55&&size.h>=3.52);
 const rings=[0,size.roof*.29/2.35,size.roof*1.10/2.35,size.roof],points=new Map(rings.map(y=>[y,new Set()]));
 const colors=new Set();
 for(let i=0;i<roof.length;i+=7){
   assert(roof.subarray(i,i+7).every(Number.isFinite));
   const Y=roof[i+1]-h,ring=rings.find(y=>Math.abs(Y-y)<1e-5),rad=Math.hypot(roof[i]-x,roof[i+2]-z);
   assert(ring!==undefined);assert(rad<=R+1e-5);assert.equal(roof[i+6],0);
   points.get(ring).add([roof[i],roof[i+1],roof[i+2]].map(a=>Math.round(a*1e4)).join(','));
   const rgb=[...roof.subarray(i+3,i+6)].map(a=>Math.round(a*255));colors.add(rgb.join(','));
   const dark=s?[51,97,137]:[173,76,70], bright=s?[53,117,152]:[230,87,55],delta=bright.map((x,j)=>x-dark[j]);
   const level=rgb.reduce((n,x,j)=>n+(x-dark[j])*delta[j],0)/delta.reduce((n,x)=>n+x*x,0);
   assert(level>=-.025&&level<=1.025&&rgb.reduce((n,x,j)=>n+(x-dark[j]-level*delta[j])**2,0)<=3.0625,'roof shader ramp no longer recognized');
 }
 assert([...points.values()].every(s=>s.size===12));assert(colors.size>=(s?16:21),'soft baked color across roof courses including new plot phases');
 assert.equal(require(path+'/static-visibility.js').indexStaticTriangles(roof).data.length/7,48,'shared roof vertices and shade at every join');
 for(let i=0;i<roof.length;i+=21){
   const u=[roof[i+7]-roof[i],roof[i+8]-roof[i+1],roof[i+9]-roof[i+2]],v=[roof[i+14]-roof[i],roof[i+15]-roof[i+1],roof[i+16]-roof[i+2]];
   assert(Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])>1e-6);
 }
}
assert.equal(total,2376);
if(old){const a=old.village(),b=S.village();assert(b.mesh.finish().length<=a.mesh.finish().length+2500*7);assert.equal(a.crowns.length,b.crowns.length);}
console.log('PASS 11 roofs, 2376 roof refs, continuous rings and shades, full domestic width, unchanged mill roof and finial');
if(old){
 let runs=0;
 const road=[[5,18],[8,12],[8,0],[8,-8],[9,-13],[11,-13],[13,-13],[15,-13],[16.5,-11],[20,-11],[24,-14],...A.cottageTrail];
 function walk(g,x,z){g.yaw=0;g.run=true;for(let i=0;i<1200;i++){const dx=x-g.x,dz=z-g.z,d=Math.hypot(dx,dz);if(d<.25&&!g.air){g.stickX=g.stickY=0;g.run=false;return;}g.stickX=dx/d;g.stickY=dz/d;g.update(1/60)}throw Error('blocked '+[g.x,g.y,g.z,x,z]);}
 for(const hero of [0,1])for(const q of ['high','balanced']){
  const g=new (require(path+'/play.js').Game)(),base=new (require(oldPath+'/play.js').Game)();
  for(const a of [g,base]){a.hero=hero;a.quality=q;for(const p of road)walk(a,...p);}
  assert(g.hp===5&&!g.air&&!g.shoreRecoveryCount&&base.hp===5&&!base.air&&!base.shoreRecoveryCount);
  for(const a of [g,base])for(const p of [...road].reverse().concat([[0,20]]))walk(a,...p);
  assert(g.hp===5&&!g.air&&!g.shoreRecoveryCount&&base.hp===5&&!base.air&&!base.shoreRecoveryCount);runs++;
 }
 console.log('PASS',runs,'full east village cottage ridge out-and-back game routes, both heroes/graphics, both baseline and replanned housing paths safe');
}
