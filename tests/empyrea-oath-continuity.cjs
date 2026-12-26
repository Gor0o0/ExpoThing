'use strict';
const assert=require('node:assert/strict');
const root=process.argv[2],{oathClearView,oathSteadyView}=require(root+'/oath-camera.js'),{cameraClearance,cameraSolids}=require(root+'/camera-clearance.js'),{height}=require(root+'/island.js'),{riteSkyBeat,riteOathCue}=require(root+'/empyrea.js');
const clamp=t=>Math.max(0,Math.min(1,t));
const smooth=t=>{t=clamp(t);return t*t*(3-2*t)};
const wrap=t=>Math.atan2(Math.sin(t),Math.cos(t));
const mix=(a,b,w)=>a+(b-a)*w;
const angle=(eye,look)=>Math.atan2(eye[0]-look[0],eye[2]-look[2]);
const near=(x,y)=>assert(Math.abs(x-y)<1e-8,[x,y]);
const fixtures=[[18,33.65,24,33.65,.65],[18,33.65,12,33.65,.65],[16.56,33.8,16.56,27.8,Math.PI],[18,35.9,24,35.9,-.9],[13.2,34.8,8,34.8,0],[10,-32,10,-39,0],[10,-32,18,-32,.65]];
function frame(f,tier,age){
 const [x,z,ex,ez,yaw]=f,y=height(x,z),ey=height(ex,ez),dx=ex-x,dz=ez-z,range=Math.hypot(dx,dz),bearing=Math.atan2(dx,dz);
 const sky=riteSkyBeat('oath',age),oath=riteOathCue(age),fx=smooth(age/.15)*smooth((2.3-age)/.23),q=Math.min(.32,3/Math.max(1,range))*fx;
 const dist=5.25+1.35*sky.strength+.95*oath.frame+Math.min(3.2,range*.34)*fx,pitch=.28-.18*sky.strength-.10*oath.frame;
 let lx=x+dx*q,lz=z+dz*q,ly=y+1.66+.77*oath.frame;
 let cx=lx-Math.sin(yaw)*Math.cos(pitch)*dist,cz=lz+Math.cos(yaw)*Math.cos(pitch)*dist,cy=Math.max(y+1.66+Math.sin(pitch)*dist,height(cx,cz)+.53);
 const returnWeight=age<2.18?1-smooth((age-1.12)/1.06):0;
 if(age<2.18){
  const u=smooth((age-.40)/.84),w=returnWeight,theta=bearing+Math.PI+.94-.22*u,yaw0=Math.atan2(cx-lx,cz-lz);
  const a=yaw0+w*wrap(theta-yaw0),boom=mix(Math.hypot(cx-lx,cz-lz),6.5+.28*range+.24*tier+.8*u,w);
  lx=mix(lx,x+.42*dx,w);lz=mix(lz,z+.42*dz,w);ly=mix(ly,y+2.44+.38*(ey-y)+.48*u,w);
  cx=lx+boom*Math.sin(a);cz=lz+boom*Math.cos(a);cy=Math.max(mix(cy,y+1.18+1.38*u,w),height(cx,cz)+.53);
 }
 return {look:[lx,ly,lz],desired:[cx,cy,cz],actor:[x,y+1.5,z],target:age<2.18?[ex,ey+1.4,ez]:null,returnWeight};
}
let checked=0,oldMax=0,newMax=0,flips=0,failures=0;
for(const f of fixtures)for(const tier of [1,2,3])for(const fps of [20,30,60,120]){
 const dt=1/fps;let prev=null,oldAngle=null,oldPref=0;
 for(let i=0;i<Math.floor(2.3*fps);i++){
  const age=.4+i*dt,v=frame(f,tier,age),args=[v.look,v.desired,v.actor,v.target];
  const old=oathClearView(...args,oldPref,v.returnWeight);
  if(old){const a=angle(old.eye,v.look);if(oldAngle!==null&&age<2.18){const d=Math.abs(wrap(a-oldAngle));oldMax=Math.max(oldMax,d/dt);if(d>.5)flips++;}oldAngle=a;oldPref=old.preference;}
  const actual=oathSteadyView(...args,prev,dt,v.returnWeight);assert(actual,[f,tier,fps,age]);
  assert.equal(cameraClearance(v.actor,actual.eye,1,0,cameraSolids),1);
  if(v.target)assert.equal(cameraClearance(v.target,actual.eye,1,0,cameraSolids),1);
  if(prev){const d=Math.abs(wrap(actual.heading-prev.heading));newMax=Math.max(newMax,d/dt);if(d>5.2*dt+1e-6)failures++;}
  // Repeated same-clock renders cannot advance an alternate shoulder.
  if(i%11===0){const duplicate=oathSteadyView(...args,actual,0,v.returnWeight);assert(duplicate);near(wrap(duplicate.heading-actual.heading),0);}
  prev=actual;checked++;
 }
}
assert(flips>0,{oldMax,flips});
console.log('PASS Oath continuous wall-side return',checked,'camera samples; old peak rad/s',oldMax,'old >.5rad single-step flips',flips,'new peak',newMax,'bounded exceptions',failures);
assert.equal(failures,0);
// Obstructed authored yaw can remain held after the cinematic lens has
// ended. Once user yaw points at the free side, converge exactly back
// without perpetuating the alternate camera.
const look=[0,1.3,1],actor=look,blocked=[2.5,1.5,1],solid=[{kind:'box',min:[1,0,0],max:[3,3,2]}],floor=()=>0;
let state=oathSteadyView(look,blocked,actor,null,null,.016,0,solid,floor);assert(state&&state.constrained);
const free=[-2.5,1.5,1];
for(let i=0;i<120;i++){
 const next=oathSteadyView(look,free,actor,null,state,1/60,0,solid,floor);
 assert(next&&cameraClearance(actor,next.eye,1,0,solid)===1);
 assert(Math.abs(wrap(next.heading-state.heading))<=5.2/60+1e-8);
 state=next;
}
assert.equal(state.eye,free);
assert.equal(state.constrained,false);
console.log('PASS ordinary recovery converges exactly once user yaw clears the blocker');
