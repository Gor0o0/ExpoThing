'use strict';
const assert=require('node:assert/strict');
const {CoopDownVisual,COOP_DOWN_POSE,coopDownLeg,coopDownArm}=require('../src/game/coop-down-visual.ts');
for(const fps of [20,30,60,120]){
 const a=new CoopDownVisual(),b=new CoopDownVisual(),dt=1/fps;
 assert.equal(a.sample(0,5,dt),0);assert.equal(b.sample(1,5,dt),0);
 let prev=0;
 for(let i=0;i<Math.ceil(.38*fps)+1;i++){const w=a.sample(0,0,dt);assert(w>=prev&&w<=1);prev=w;assert.equal(b.sample(1,5,dt),0);}
 assert.equal(prev,1);
 for(let i=0;i<fps;i++)assert.equal(a.sample(0,0,dt),1);
 for(let i=0;i<Math.ceil(.68*fps)+1;i++){const w=a.sample(0,2,dt);assert(w<=prev&&w>=0);prev=w;}
 assert.equal(prev,0);
 assert.equal(a.sample(null,0,dt),0);assert.equal(a.sample(0,0,dt),1);
 assert.equal(a.sample(1,5,dt),0);
}
const p=new CoopDownVisual();p.sample(0,5,0);assert(p.sample(0,0,100)<.1,'long frame cannot instantly finish collapse');
assert.notDeepEqual(coopDownArm(-1),coopDownArm(1));assert.notDeepEqual(coopDownLeg(-1),coopDownLeg(1));
for(const side of [-1,1]){
 const leg=coopDownLeg(side),hip=.57-COOP_DOWN_POSE.lower;
 const knee=hip-.25*Math.cos(leg.thigh),ankle=knee-.265*Math.cos(leg.thigh+leg.knee);
 assert(knee>=.045&&ankle>=.02&&ankle<.11,'both feet/one knee close to ground');
 assert(Math.abs(leg.thigh+leg.knee+leg.ankle)<1e-8,'foot level');
}
console.log('PASS isolated co-op collapse/rise at four frame rates, reconnect, role separation, bounded dt, asymmetric grounded knee and arms; no Game/room state');
