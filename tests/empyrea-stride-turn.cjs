'use strict';
const assert=require('node:assert/strict');
const root=process.argv[2],old=process.argv[3];
const {Game}=require(root+'/play.js');
const {height}=require(root+'/island.js');
const {riteStride}=require(root+'/empyrea.js');
const {gaitFoot}=require(root+'/animation.js');
const angle=(d)=>Math.atan2(Math.sin(d),Math.cos(d));
const difference=(a,b)=>Math.abs(angle(a-b));
const close=(a,b,tol=1e-8)=>assert(Math.abs(a-b)<tol,[a,b]);
const make=(C,behind=true)=>{
 const g=new C();g.hero=1;g.riteEnabled=true;g.x=10;g.z=-32;g.y=g.supportY=height(g.x,g.z);g.yaw=0;g.face=0;
 const x=behind?10:18,z=behind?-39:-32;
 g.enemies=[{x,z,homeX:x,homeZ:z,hp:20,stun:20,windup:0,cooldown:10,flash:-5,face:0}];g.stickY=1;return g;
};
let cases=0,oldPeak=0,newPeak=0,oldBootJump=0,newBootJump=0;
for(const fps of [20,30,60,120])for(const delay of [0,.015,.033,.05])for(const behind of [true,false]){
 const step=1/fps,g=make(Game,behind),b=old?make(require(old+'/play.js').Game,behind):null;
 const games=b?[g,b]:[g],tick=(dt)=>{for(const a of games)a.update(dt);if(b)assert.equal(JSON.stringify(g),JSON.stringify(b));};
 for(let k=0;k<Math.ceil(.25*fps);k++)tick(step);
 for(let beat=0;beat<3;beat++){
  for(const a of games)a.attack();
  if(b)assert.equal(JSON.stringify(g),JSON.stringify(b));
  const e=g.fxEvents.filter(e=>e.rite).at(-1);assert.equal(e.rite.beat,beat);assert.equal(g.enemies[0].hp,19-beat);
  const target=[e.x,e.z,e.angle,e.rite.caster.slice()];
  const pose=()=>{const age=g.time-e.time;return [g.rite.movingStride(age,g.pace,g.face,g.direction()).face,riteStride(age,g.pace,g.face,g.direction()).face]};
  if(delay)tick(delay);
  const start=pose(),prevStick=[g.stickX,g.stickY];
  for(const a of games){a.stickX=-prevStick[0];a.stickY=-prevStick[1];}
  const flipped=pose();
  // Between identical simulation clock samples, changing just the stick
  // used to rotate the pelvis and both feet by pi. Not one pixel of
  // angular presentation should change until the simulation advances.
  close(difference(start[0],flipped[0]),0);
  oldPeak=Math.max(oldPeak,difference(start[1],flipped[1]));
  for(const side of [-1,1]){
   const f=gaitFoot(g.stride,side,g.pace,.545);
   if(f.lift!==0)continue;
   const r=Math.hypot(.115,f.z);
   oldBootJump=Math.max(oldBootJump,2*r*Math.sin(difference(start[1],flipped[1])/2));
   newBootJump=Math.max(newBootJump,2*r*Math.sin(difference(start[0],flipped[0])/2));
  }
  let last=flipped[0];
  while(g.time-e.time<.28-1e-8){
   const dt=Math.min(step,.28-(g.time-e.time));
   tick(dt);const q=pose();const jump=difference(q[0],last);
   newPeak=Math.max(newPeak,jump/dt);
   // Continuous rate envelope even as the legacy movement facing
   // catches the new direction, through the authored .065/.24 blend.
   assert(jump<48*dt+.045, {fps,delay,behind,beat,jump,dt});
   last=q[0];assert.deepEqual([e.x,e.z,e.angle,e.rite.caster],target);
  }
  close(difference(pose()[0],g.face),0);
  tick(.06);cases++;
 }
}
// Every neutral release and opposing-angle jitter is also visually
// latched at the same clock, not a render-cadence dependency.
for(const len of [0,.08,.2,1])for(const a of [-Math.PI-1e-8,Math.PI+1e-8]){
 const g=make(Game);for(let i=0;i<15;i++)g.update(1/60);
 g.attack();g.update(1/60);
 const pose=()=>g.rite.movingStride(g.time-g.rite.lastAction,g.pace,g.face,g.direction()).face;
 const previous=pose();g.stickX=len*Math.sin(a);g.stickY=len*Math.cos(a);
 close(difference(previous,pose()),0);
 for(let i=0;i<18;i++)g.update(1/60);
 close(difference(pose(),g.face),0);
 g.clear();const sample=g.rite.movingStride(0,0,g.face,g.direction());close(sample.face,g.face);
}
assert(oldPeak>3.1&&oldBootJump>.2&&newBootJump===0,{oldPeak,oldBootJump,newBootJump});
console.log('PASS Yuki three M1 directional reversal cases',cases,'old instantaneous hip degrees',oldPeak*180/Math.PI,'new',0,'old support boot angular displacement m',oldBootJump,'new',newBootJump,'peak continuous sampled radians/s',newPeak,'target and JSON unchanged');
