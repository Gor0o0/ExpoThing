'use strict';
const assert=require('node:assert/strict');
const {chargeTravel,chargeStep,trainingGround}=require('../src/game/coopRoom.ts');
const {height,obstacles}=require(process.argv[2]+'/island.js');
for(const [x,z,r] of obstacles){
 const dx=Math.max(-3.65-x,0,x-3.65),dz=Math.max(15.2-z,0,z-21.8);
 assert(Math.hypot(dx,dz)>r+.4,'verified collision-free rectangle plus player radius');
}
let count=0,maxError=0;
for(const x of [-3.65,-2,0,2,3.65])for(const z of [15.2,17,20,21.8])for(let i=0;i<32;i++){
 const a=i*Math.PI/16,p={x,y:trainingGround(x,z),z},q=chargeStep(p,a,2.2,null);
 assert(q.x>=-3.65&&q.x<=3.65&&q.z>=15.2&&q.z<=21.8);
 assert(Math.hypot(q.x-x,q.z-z)<=2.200001);
 for(let j=0;j<=20;j++){
  const t=j/20,X=x+(q.x-x)*t,Z=z+(q.z-z)*t;
  maxError=Math.max(maxError,Math.abs(height(X,Z)-trainingGround(X,Z)));
 }
 count++;
}
assert(maxError<.035);assert.equal(chargeTravel(0),0);assert.equal(chargeTravel(250),0);
assert(chargeTravel(525)>1.7&&chargeTravel(525)<1.9);assert.equal(chargeTravel(1050),2.2);
const close=chargeStep({x:0,y:trainingGround(0,20),z:20},Math.PI,2.2,{x:0,y:trainingGround(0,19),z:19});
assert(Math.abs(close.z-19.6)<1e-8);
const backwards=chargeStep({x:0,y:3.55,z:20},Math.PI,2.2,{x:0,y:3.55,z:21});
assert.equal(backwards.amount,0);
console.log('PASS '+count+' bounded charged paths and player-radius obstacle clearance, exact curve and close target stop, max ground error '+maxError.toFixed(5)+'m');
