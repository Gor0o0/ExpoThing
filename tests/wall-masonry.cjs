const assert=require('node:assert/strict');
const path=process.argv[2],{windRuin:w,ruinWallLaunch,ruinLanding}=require(path+'/island.js'),{windRuinMesh,ruinMarkers}=require(path+'/scenery.js'),{Game}=require(path+'/play.js'),{wallFaceZ,wallTop}=require(path+'/wall-run.js');
const d=windRuinMesh().finish(),eps=1e-5;
assert(d.length%21===0&&d.every(Number.isFinite));
const all=[];
for(let i=0;i<d.length;i+=21){
 const p=[0,7,14].map(k=>[d[i+k],d[i+k+1],d[i+k+2]]);
 all.push(p);
 for(const [x,y,z] of p)assert(x>=w.minX-eps&&x<=w.maxX+eps&&y>=w.baseY-eps&&y<=w.topY+eps&&z>=w.minZ-eps&&z<=w.maxZ+.035+eps);
}
const area=(p,q,r)=>Math.abs((q[0]-p[0])*(r[1]-p[1])-(r[0]-p[0])*(q[1]-p[1]))/2;
function coverage(tris,X,Y,A,B){
 const expected=(Y-X)*(B-A),sum=tris.reduce((n,t)=>n+area(...t),0);
 assert(Math.abs(sum-expected)<1e-4);
 for(const triangle of tris)assert(area(...triangle)>1e-6);
 for(let i=0;i<59;i++)for(let j=0;j<41;j++){
   const point=[X+(Y-X)*(i+.379)/59,A+(B-A)*(j+.227)/41],inside=(p,q,r)=>(p[0]-r[0])*(q[1]-r[1])-(q[0]-r[0])*(p[1]-r[1]);
   let hits=0,edge=0;
   for(const [a,b,c] of tris){
     const ds=[inside(point,a,b),inside(point,b,c),inside(point,c,a)];
     if(ds.every(v=>v>=-1e-7)||ds.every(v=>v<=1e-7)){if(ds.some(v=>Math.abs(v)<1e-7))edge++;else hits++;}
   }
   assert(hits===1||hits===0&&edge>=2,'facade or top has overlapping/missing coverage');
 }
}
for(const z of [w.minZ,w.maxZ]){
 const tris=all.filter(p=>p.every(q=>Math.abs(q[2]-z)<eps)).map(p=>p.map(([x,y])=>[x,y]));
 coverage(tris,w.minX,w.maxX,w.baseY,w.topY);
}
const top=all.filter(p=>p.every(q=>Math.abs(q[1]-w.topY)<eps)).map(p=>p.map(([x,,z])=>[x,z]));
coverage(top,w.minX,w.maxX,w.minZ,w.maxZ);
if(process.argv[3]){
 const old=require(process.argv[3]+'/scenery.js');
 assert(d.length<old.windRuinMesh().finish().length);
 const cues=data=>{
   const out=[];for(let i=0;i<data.length;i+=21)if([0,7,14].every(k=>data[i+k+2]>w.maxZ+.020))out.push(...data.slice(i,i+21));
   return out;
 };
 assert.deepEqual(cues(d),cues(old.windRuinMesh().finish()),'wind-run ribbons and arrow cues changed');
 assert.deepEqual(ruinMarkers().finish(),old.ruinMarkers().finish(),'existing landing/approach markers changed');
}
for(const dt of [.05,1/30,1/60,1/120]){
 const a=new Game(),steer=(x,z)=>{for(let i=0;i<Math.ceil(12/dt);i++){const d=Math.hypot(x-a.x,z-a.z);if(d<.17)break;a.stickX=(x-a.x)/d;a.stickY=(z-a.z)/d;a.update(dt);}a.stickX=a.stickY=0;};
 const wait=t=>{for(let i=0;i<Math.ceil(t/dt);i++)a.update(dt);};
 for(const [x,z] of [[2,27],[12,28],[12,36.7],[ruinWallLaunch.x,ruinWallLaunch.z]])steer(x,z);
 assert(a.hp===5&&!a.air&&a.y>3.9&&a.wallHint);
 a.stickY=-1;a.jump();for(let i=0;i<Math.ceil(1/dt)&&!a.wallJumpReady;i++)a.update(dt);
 assert(a.wallJumpReady&&!a.wallRunning&&a.air&&a.z<=wallFaceZ+.075);
 a.stickY=0;a.stickX=1;wait(.55);assert(a.wallRunning&&a.wallJumpReady&&a.wallDirection===1);
 a.jump();a.stickX=0;a.stickY=-1;for(let i=0;i<Math.ceil(1/dt);i++){a.update(dt);if(a.z<34.85)break;}
 a.stickX=a.stickY=0;wait(.7);assert(!a.air&&wallTop(a.x,a.z,a.y)&&a.y===w.topY);
 steer(21.7,34.8);steer(ruinLanding.x,ruinLanding.z);wait(.5);assert(a.collected&(1<<17)&&a.hp===5);
}
console.log('PASS coplanar wall masonry: both complete faces and top exact area/coverage, intact gust arrows, horizontal run and wall jump at four rates');
