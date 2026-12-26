'use strict';
const assert=require('node:assert/strict');
const root=process.argv[2],{oathClearView}=require(root+'/oath-camera.js'),{cameraClearance,cameraSolids}=require(root+'/camera-clearance.js'),{height}=require(root+'/island.js'),{Game}=require(root+'/play.js');
const near=(a,b)=>assert(Math.abs(a-b)<1e-8,[a,b]);
const point=(x,y,z)=>[x,y,z];
const floor=()=>0;
const solids=[{kind:'box',min:[1,0,0],max:[3,3,2]}];
let look=point(0,1.3,1),eye=point(2.54,1.52,1);
let safe=oathClearView(look,eye,look,null,0,1,solids,floor);
assert(safe&&safe.turn!==0);near(Math.hypot(safe.eye[0]-look[0],safe.eye[2]-look[2]),2.54);
assert.equal(cameraClearance(look,safe.eye,1,0,solids),1);
const same=oathClearView(look,safe.eye,look,null,0,1,solids,floor);
assert.deepEqual(same.eye,safe.eye);assert.equal(same.turn,0);
const recheck=oathClearView(look,eye,look,null,safe.preference,1,solids,floor);
assert.equal(recheck.preference,safe.preference);assert.deepEqual(recheck.eye,safe.eye);
const empty=oathClearView(look,eye,look,null,0,1,[],floor);assert.equal(empty.eye,eye);
for(const [x,z,ex,ez] of [[18,33.65,24,33.65],[18,33.65,12,33.65],[16.56,33.8,16.56,27.8],[18,35.9,24,35.9],[13.2,34.8,8,34.8]]){
 const y=height(x,z),ey=height(ex,ez),actor=point(x,y+1.5,z),target=point(ex,ey+1.4,ez);
 const theta=Math.atan2(ex-x,ez-z),range=Math.hypot(ex-x,ez-z);
 const g=new Game();g.hero=1;g.riteEnabled=true;g.x=x;g.z=z;g.y=g.supportY=y;g.enemies=[{x:ex,z:ez,homeX:ex,homeZ:ez,hp:20,stun:20,windup:0,cooldown:10,flash:-5,face:0}];g.rite.gauge=4;g.charge=3;g.ultimate();const event=g.fxEvents.find(e=>e.rite);assert.equal(event.x,ex);assert.equal(event.z,ez);
 const before=JSON.stringify(g);
 for(const tier of [1,2,3]){
  let pref=0;
  for(let n=0;n<10;n++){
   const u=n/10,turn=theta-.52+.42*u,look=point(x,y+1.3+.12*u,z),d=2.54+.47*u,cx=x+d*Math.sin(turn),cz=z+d*Math.cos(turn);
   const desired=point(cx,Math.max(y+1.52-.48*u,height(cx,cz)+.53),cz);
   const s=oathClearView(look,desired,actor,null,pref);
   assert(s, [x,z,tier,n,'portrait']);pref=s.preference;
   assert.equal(cameraClearance(actor,s.eye,1,0,cameraSolids),1);
   assert(Math.hypot(s.eye[0]-look[0],s.eye[2]-look[2])>=1.85);
  }
  pref=0;
  for(let n=0;n<10;n++){
   const u=n/10,turn=theta+Math.PI+.94-.22*u,look=point(x+.42*(ex-x),y+2.44+.38*(ey-y)+.48*u,z+.42*(ez-z)),d=6.5+.28*range+.24*tier+.8*u,cx=look[0]+d*Math.sin(turn),cz=look[2]+d*Math.cos(turn);
   const desired=point(cx,Math.max(y+1.18+1.38*u,height(cx,cz)+.53),cz);
   const s=oathClearView(look,desired,actor,target,pref);
   assert(s,[x,z,tier,n,'reveal']);pref=s.preference;
   assert.equal(cameraClearance(actor,s.eye,1,0,cameraSolids),1);
   assert.equal(cameraClearance(target,s.eye,1,0,cameraSolids),1);
   assert(Math.hypot(s.eye[0]-look[0],s.eye[2]-look[2])>=4.2);
  }
 }
 assert.equal(JSON.stringify(g),before);
}
console.log('PASS Oath clear-side portrait/reveal 300 actual ruin camera scenarios, 1/2/3 tier, both actor and target rays clear, unblocked exact, unchanged game');
