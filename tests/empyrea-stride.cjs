'use strict';
const assert=require('node:assert/strict');
const base=process.argv[2],old=process.argv[3];
const {riteStride,riteStrideAccent,riteNormalMotion,riteMovingAim}=require(base+'/empyrea.js');
const {gaitFoot}=require(base+'/animation.js');
const {height}=require(base+'/island.js');
const {Game}=require(base+'/play.js');
const close=(x,y)=>assert(Math.abs(x-y)<1e-8,[x,y]);
let supports=0,swings=0;
for(const beat of [0,1,2])for(const speed of [2.2,5.25,9])for(let k=0;k<360;k++){
 const stride=k*Math.PI/180;
 const a=riteNormalMotion(.14,beat);
 let planted=0;
 for(const side of [-1,1]){
  const foot=gaitFoot(stride,side,speed,.545);
  const tuck=riteStrideAccent(foot.lift,beat,side,a.release);
  if(foot.lift===0){close(tuck,0);supports++;planted++;}
  else{assert(tuck>0&&tuck<=.32);swings++;}
  const {thigh:t,knee:n,ankle:b}=foot;
  close(t-.68*tuck+n+tuck+b-.32*tuck,t+n+b);
  assert(n+tuck<Math.PI);
 }
 assert(planted>0);
}
for(const angle of [-3.14,-1,0,1,3.14]){
 const stick={angle,len:1};
 close(riteStride(0,0,2,stick).face,2);
 close(riteStride(.25,5,2,stick).face,2);
 close(riteStride(.12,5,2,{angle,len:0}).face,2);
 close(Math.cos(riteStride(0,5,2,stick).face-angle),1);
}
function trial(C,fps,range){
 const g=new C();g.hero=1;g.riteEnabled=true;g.x=10;g.z=-32;g.y=g.supportY=height(g.x,g.z);g.yaw=0;g.face=0;
 g.enemies=[{x:10+range,z:-32,homeX:10+range,homeZ:-32,hp:20,stun:20,windup:0,cooldown:10,flash:-5,face:0}];
 g.stickY=1;
 for(let k=0;k<fps*.15;k++)g.update(1/fps);
 for(let i=0;i<3;i++){
  const x=g.x,z=g.z;g.attack();const e=g.fxEvents.filter(e=>e.rite).at(-1);
  assert.equal(e.rite.beat,i);
  if(range===8){close(e.x,18);close(e.z,-32);assert.equal(g.enemies[0].hp,19-i);}
  else close(Math.hypot(e.x-x,e.z-z),6.5);
  for(let k=0;k<Math.round(.35*fps);k++){
   const age=g.time-e.time;
   if(age<.28){
    const q=riteStride(age,g.pace,g.face,g.direction());
    assert(Math.abs(q.face)<.15);
    const aim=riteMovingAim('beam',age,q.face,g.x,g.z,e.x,e.z,1);
    if(age>.075&&age<.175&&range===8){assert(aim.torso>.9);close(aim.bearing,Math.atan2(18-g.x,-32-g.z));}
   }
   g.update(1/fps);
  }
 }
 return JSON.stringify(g);
}
for(const fps of [20,30,60,120])for(const d of [8,11]){
 const state=trial(Game,fps,d);
 if(old)assert.equal(state,trial(require(old+'/play.js').Game,fps,d));
}
console.log('PASS Yuki moving M1, 3 beats, grounded support',supports,'swing',swings,'pitch preserved, remote/fallback, four step rates');
